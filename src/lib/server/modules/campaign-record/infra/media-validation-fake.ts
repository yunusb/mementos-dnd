import type { RetainedRawAudioReference } from '$lib/modules/campaign-record/core/domain/entities';
import type {
	MediaValidationPort,
	MediaValidationResult
} from '$lib/modules/campaign-record/core/spi';
import type { SessionAudioFileCandidate } from '$lib/modules/campaign-record/core/domain/entities';

export const maxLocalSessionAudioSizeBytes = 1_073_741_824;
export const maxLocalSessionAudioDurationSeconds = 21_600;

export interface FakeMediaValidationAdapterOptions {
	defaultDurationSeconds?: number;
	durationSecondsByReferenceId?: Record<string, number>;
}

export class FakeMediaValidationAdapter implements MediaValidationPort {
	private readonly defaultDurationSeconds: number;
	private readonly durationSecondsByReferenceId: Record<string, number>;

	constructor(options: FakeMediaValidationAdapterOptions = {}) {
		this.defaultDurationSeconds = options.defaultDurationSeconds ?? 7200;
		this.durationSecondsByReferenceId = options.durationSecondsByReferenceId ?? {};
	}

	async validateRetainedAudio(input: {
		retainedObject: Omit<RetainedRawAudioReference, 'durationSeconds'>;
		expectedFile: SessionAudioFileCandidate;
	}): Promise<MediaValidationResult> {
		const contentType = input.retainedObject.contentType;
		const sizeBytes = input.retainedObject.sizeBytes;
		const durationSeconds =
			this.durationSecondsByReferenceId[input.retainedObject.referenceId] ??
			this.defaultDurationSeconds;

		if (
			!isAcceptedCompressedAudio(input.retainedObject.fileName, contentType) ||
			!isAcceptedCompressedAudio(input.expectedFile.fileName, input.expectedFile.contentType)
		) {
			return { ok: false, reason: 'unsupported_format' };
		}

		if (sizeBytes > maxLocalSessionAudioSizeBytes) {
			return { ok: false, reason: 'file_too_large', sizeBytes };
		}

		if (durationSeconds > maxLocalSessionAudioDurationSeconds) {
			return { ok: false, reason: 'duration_too_long', durationSeconds };
		}

		return {
			ok: true,
			metadata: {
				contentType,
				sizeBytes,
				durationSeconds
			}
		};
	}
}

function isAcceptedCompressedAudio(fileName: string, contentType: string): boolean {
	const normalizedFileName = fileName.toLowerCase();
	const normalizedContentType = contentType.toLowerCase();

	if (normalizedFileName.endsWith('.mp3')) {
		return normalizedContentType === 'audio/mpeg' || normalizedContentType === 'audio/mp3';
	}

	if (normalizedFileName.endsWith('.m4a') || normalizedFileName.endsWith('.mp4')) {
		return normalizedContentType === 'audio/mp4' || normalizedContentType === 'audio/x-m4a';
	}

	if (normalizedFileName.endsWith('.webm')) {
		return normalizedContentType === 'audio/webm';
	}

	if (normalizedFileName.endsWith('.ogg') || normalizedFileName.endsWith('.opus')) {
		return normalizedContentType === 'audio/ogg' || normalizedContentType === 'audio/opus';
	}

	return false;
}
