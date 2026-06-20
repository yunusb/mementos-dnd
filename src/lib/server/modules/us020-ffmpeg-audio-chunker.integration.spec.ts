import { execFile } from 'node:child_process';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

import { describe, expect, it } from 'vitest';

import {
	planAudioChunks,
	resolveAudioChunkPolicy
} from '$lib/modules/session-processing/core/chunking';
import {
	campaignId,
	campaignSessionId,
	processingJobId
} from '$lib/modules/session-processing/core/domain/value-objects';
import { FfmpegAudioChunker } from '$lib/server/modules/session-processing/infra/ffmpeg-audio-chunker';

const execFileAsync = promisify(execFile);

describe('US020 ffmpeg audio chunking adapter', () => {
	it('segments a generated safe fixture into private chunk artifacts and cleans them up', async () => {
		const workspace = await mkdtemp(path.join(tmpdir(), 'mementos-us020-ffmpeg-'));
		try {
			const inputPath = path.join(workspace, 'safe-fixture.wav');
			const outputDirectory = path.join(workspace, 'chunks');
			await generateSafeAudioFixture(inputPath);
			const plan = planAudioChunks({
				jobId: processingJobId('processing-job-ffmpeg-001'),
				campaignId: campaignId('campaign-m001'),
				sessionId: campaignSessionId('session-001'),
				sourceRawAudioReferenceId: 'raw-audio-generated-fixture',
				totalDurationSeconds: 6,
				policy: resolveAudioChunkPolicy({
					providerCapability: { maxRequestDurationSeconds: 4 },
					configuration: {
						targetChunkDurationSeconds: 4,
						overlapSeconds: 1,
						safetyMarginSeconds: 0,
						concurrency: 1
					}
				})
			});

			const chunker = new FfmpegAudioChunker({ ffmpegPath: 'ffmpeg' });
			const result = await chunker.segmentAudio({
				inputPath,
				outputDirectory,
				plan,
				outputExtension: 'wav'
			});

			expect(result.artifacts).toHaveLength(2);
			expect(result.artifacts).toStrictEqual([
				expect.objectContaining({
					chunkId: 'processing-job-ffmpeg-001-chunk-0001',
					chunkIndex: 0,
					startOffsetSeconds: 0,
					endOffsetSeconds: 4,
					processingMode: 'stream_copy',
					privateArtifact: true,
					cleanupRequired: true
				}),
				expect.objectContaining({
					chunkId: 'processing-job-ffmpeg-001-chunk-0002',
					chunkIndex: 1,
					startOffsetSeconds: 3,
					endOffsetSeconds: 6,
					processingMode: 'stream_copy',
					privateArtifact: true,
					cleanupRequired: true
				})
			]);

			for (const artifact of result.artifacts) {
				expect(artifact.outputPath.startsWith(outputDirectory)).toBe(true);
				expect((await stat(artifact.outputPath)).size).toBeGreaterThan(0);
			}

			await chunker.cleanupArtifacts(result.artifacts);

			for (const artifact of result.artifacts) {
				await expect(stat(artifact.outputPath)).rejects.toThrow();
			}
		} finally {
			await rm(workspace, { recursive: true, force: true });
		}
	});

	it('can re-encode provider chunks with a configured audio filter for quiet fixtures', async () => {
		const workspace = await mkdtemp(path.join(tmpdir(), 'mementos-us020-ffmpeg-filter-'));
		try {
			const inputPath = path.join(workspace, 'quiet-fixture.wav');
			const outputDirectory = path.join(workspace, 'chunks');
			await generateQuietAudioFixture(inputPath);
			const inputMeanVolume = await meanVolumeDb(inputPath);
			const plan = planAudioChunks({
				jobId: processingJobId('processing-job-ffmpeg-filter-001'),
				campaignId: campaignId('campaign-m001'),
				sessionId: campaignSessionId('session-001'),
				sourceRawAudioReferenceId: 'raw-audio-quiet-fixture',
				totalDurationSeconds: 6,
				policy: resolveAudioChunkPolicy({
					providerCapability: { maxRequestDurationSeconds: 4 },
					configuration: {
						targetChunkDurationSeconds: 4,
						overlapSeconds: 1,
						safetyMarginSeconds: 0,
						concurrency: 1
					}
				})
			});

			const chunker = new FfmpegAudioChunker({
				ffmpegPath: 'ffmpeg',
				audioFilter: 'volume=20dB'
			});
			const result = await chunker.segmentAudio({
				inputPath,
				outputDirectory,
				plan,
				outputExtension: 'wav'
			});

			expect(result.artifacts[0].processingMode).toBe('reencoded_audio');
			const chunkMeanVolume = await meanVolumeDb(result.artifacts[0].outputPath);
			expect(chunkMeanVolume).toBeGreaterThan(inputMeanVolume + 10);

			await chunker.cleanupArtifacts(result.artifacts);
		} finally {
			await rm(workspace, { recursive: true, force: true });
		}
	});

	it('removes already-created private artifacts when a later chunk fails', async () => {
		const workspace = await mkdtemp(path.join(tmpdir(), 'mementos-us020-ffmpeg-cleanup-'));
		try {
			const inputPath = path.join(workspace, 'safe-fixture.wav');
			const outputDirectory = path.join(workspace, 'chunks');
			await generateSafeAudioFixture(inputPath);
			const validPlan = planAudioChunks({
				jobId: processingJobId('processing-job-ffmpeg-cleanup-001'),
				campaignId: campaignId('campaign-m001'),
				sessionId: campaignSessionId('session-001'),
				sourceRawAudioReferenceId: 'raw-audio-cleanup-fixture',
				totalDurationSeconds: 6,
				policy: resolveAudioChunkPolicy({
					providerCapability: { maxRequestDurationSeconds: 4 },
					configuration: {
						targetChunkDurationSeconds: 4,
						overlapSeconds: 1,
						safetyMarginSeconds: 0,
						concurrency: 1
					}
				})
			});
			const failingPlan = {
				...validPlan,
				chunks: [
					validPlan.chunks[0],
					{
						...validPlan.chunks[1],
						chunkId: 'processing-job-ffmpeg-cleanup-001-missing-dir/chunk-0002'
					}
				]
			};

			const chunker = new FfmpegAudioChunker({ ffmpegPath: 'ffmpeg' });

			await expect(
				chunker.segmentAudio({
					inputPath,
					outputDirectory,
					plan: failingPlan,
					outputExtension: 'wav'
				})
			).rejects.toThrow();

			await expect(
				stat(path.join(outputDirectory, 'processing-job-ffmpeg-cleanup-001-chunk-0001.wav'))
			).rejects.toThrow();
			await expect(
				stat(
					path.join(
						outputDirectory,
						'processing-job-ffmpeg-cleanup-001-missing-dir',
						'chunk-0002.wav'
					)
				)
			).rejects.toThrow();
		} finally {
			await rm(workspace, { recursive: true, force: true });
		}
	});
});

async function generateSafeAudioFixture(outputPath: string): Promise<void> {
	await execFileAsync('ffmpeg', [
		'-hide_banner',
		'-loglevel',
		'error',
		'-y',
		'-f',
		'lavfi',
		'-i',
		'sine=frequency=440:duration=6',
		'-ac',
		'1',
		'-ar',
		'16000',
		outputPath
	]);
}

async function generateQuietAudioFixture(outputPath: string): Promise<void> {
	await execFileAsync('ffmpeg', [
		'-hide_banner',
		'-loglevel',
		'error',
		'-y',
		'-f',
		'lavfi',
		'-i',
		'sine=frequency=440:duration=6',
		'-af',
		'volume=-40dB',
		'-ac',
		'1',
		'-ar',
		'16000',
		outputPath
	]);
}

async function meanVolumeDb(inputPath: string): Promise<number> {
	const { stderr } = await execFileAsync('ffmpeg', [
		'-hide_banner',
		'-nostats',
		'-i',
		inputPath,
		'-af',
		'volumedetect',
		'-f',
		'null',
		'-'
	]);
	const match = /mean_volume:\s*(-?\d+(?:\.\d+)?) dB/.exec(stderr);
	if (match === null) {
		throw new Error('mean_volume was not reported by ffmpeg');
	}
	return Number(match[1]);
}
