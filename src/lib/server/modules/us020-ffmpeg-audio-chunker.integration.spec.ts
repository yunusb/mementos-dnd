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
