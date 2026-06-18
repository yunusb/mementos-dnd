import { execFile } from 'node:child_process';
import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import type {
	AudioChunkPlan,
	AudioChunkPlanChunk
} from '$lib/modules/session-processing/core/chunking';

const execFileAsync = promisify(execFile);

export type FfmpegChunkProcessingMode = 'stream_copy' | 'reencoded_audio';

export interface FfmpegAudioChunkerOptions {
	ffmpegPath?: string;
}

export interface SegmentAudioInput {
	inputPath: string;
	outputDirectory: string;
	plan: AudioChunkPlan;
	outputExtension?: string;
}

export interface FfmpegAudioChunkArtifact {
	chunkId: string;
	chunkIndex: number;
	outputPath: string;
	startOffsetSeconds: number;
	endOffsetSeconds: number;
	durationSeconds: number;
	processingMode: FfmpegChunkProcessingMode;
	privateArtifact: true;
	cleanupRequired: true;
}

export interface SegmentAudioResult {
	artifacts: readonly FfmpegAudioChunkArtifact[];
}

export class FfmpegAudioChunker {
	private readonly ffmpegPath: string;

	constructor(options: FfmpegAudioChunkerOptions = {}) {
		this.ffmpegPath = options.ffmpegPath ?? 'ffmpeg';
	}

	async segmentAudio(input: SegmentAudioInput): Promise<SegmentAudioResult> {
		const outputExtension = normalizeExtension(input.outputExtension ?? 'wav');
		await mkdir(input.outputDirectory, { recursive: true });

		const artifacts: FfmpegAudioChunkArtifact[] = [];
		for (const chunk of input.plan.chunks) {
			const outputPath = path.join(input.outputDirectory, `${chunk.chunkId}.${outputExtension}`);
			const processingMode = await this.writeChunk({
				inputPath: input.inputPath,
				outputPath,
				outputExtension,
				chunk
			});
			artifacts.push({
				chunkId: chunk.chunkId,
				chunkIndex: chunk.chunkIndex,
				outputPath,
				startOffsetSeconds: chunk.requestStartSeconds,
				endOffsetSeconds: chunk.requestEndSeconds,
				durationSeconds: chunk.durationSeconds,
				processingMode,
				privateArtifact: true,
				cleanupRequired: true
			});
		}

		return { artifacts };
	}

	async cleanupArtifacts(artifacts: readonly FfmpegAudioChunkArtifact[]): Promise<void> {
		await Promise.all(artifacts.map((artifact) => rm(artifact.outputPath, { force: true })));
	}

	private async writeChunk(input: {
		inputPath: string;
		outputPath: string;
		outputExtension: string;
		chunk: AudioChunkPlanChunk;
	}): Promise<FfmpegChunkProcessingMode> {
		try {
			await this.runFfmpeg(streamCopyArgs(input));
			return 'stream_copy';
		} catch {
			await rm(input.outputPath, { force: true });
			await this.runFfmpeg(reencodeArgs(input));
			return 'reencoded_audio';
		}
	}

	private async runFfmpeg(args: readonly string[]): Promise<void> {
		await execFileAsync(this.ffmpegPath, [...args], {
			encoding: 'utf8',
			windowsHide: true
		});
	}
}

function streamCopyArgs(input: {
	inputPath: string;
	outputPath: string;
	chunk: AudioChunkPlanChunk;
}): readonly string[] {
	return [
		'-hide_banner',
		'-loglevel',
		'error',
		'-y',
		'-ss',
		String(input.chunk.requestStartSeconds),
		'-i',
		input.inputPath,
		'-t',
		String(input.chunk.durationSeconds),
		'-vn',
		'-map',
		'0:a:0',
		'-c',
		'copy',
		input.outputPath
	];
}

function reencodeArgs(input: {
	inputPath: string;
	outputPath: string;
	outputExtension: string;
	chunk: AudioChunkPlanChunk;
}): readonly string[] {
	return [
		'-hide_banner',
		'-loglevel',
		'error',
		'-y',
		'-ss',
		String(input.chunk.requestStartSeconds),
		'-i',
		input.inputPath,
		'-t',
		String(input.chunk.durationSeconds),
		'-vn',
		'-map',
		'0:a:0',
		'-c:a',
		audioCodecForExtension(input.outputExtension),
		input.outputPath
	];
}

function audioCodecForExtension(extension: string): string {
	switch (extension) {
		case 'wav':
			return 'pcm_s16le';
		case 'ogg':
			return 'libvorbis';
		default:
			return 'aac';
	}
}

function normalizeExtension(value: string): string {
	const normalized = value.trim().replace(/^\./, '').toLowerCase();
	if (!/^[a-z0-9]+$/.test(normalized)) {
		throw new Error('Invalid ffmpeg output extension');
	}

	return normalized;
}
