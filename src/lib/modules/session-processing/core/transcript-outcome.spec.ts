import { describe, expect, it } from 'vitest';

import { createSessionProcessingServiceApi } from './service';
import type { TranscriptionProviderPort, TranscriptionProviderRequest } from './spi';
import type { RunTranscriptionStepCommand } from './commands';
import { draftTranscriptOutcome, type DraftTranscriptOutcome } from './domain/entities';
import {
	campaignId,
	campaignSessionId,
	processingAttemptId,
	processingJobId,
	transcriptDraftReferenceId
} from './domain/value-objects';
import { InvalidSessionProcessingValueError } from './errors';

class SuccessfulTranscriptionProvider implements TranscriptionProviderPort {
	readonly requests: TranscriptionProviderRequest[] = [];

	constructor(private readonly outcome: DraftTranscriptOutcome) {}

	async startTranscription(request: TranscriptionProviderRequest): Promise<DraftTranscriptOutcome> {
		this.requests.push(request);
		return this.outcome;
	}
}

describe('Session Processing draft transcript outcome contract', () => {
	it('returns a normalized draft transcript outcome from successful transcription', async () => {
		const outcome = transcriptOutcome([
			{
				startOffsetSeconds: 0,
				endOffsetSeconds: 4.5,
				speakerLabel: { kind: 'placeholder', label: 'Speaker 1' },
				text: 'We reached the old bridge before dawn.'
			},
			{
				startOffsetSeconds: 4.5,
				endOffsetSeconds: 8,
				speakerLabel: { kind: 'named', label: 'Clara' },
				text: 'I checked the runes on the pillar.'
			}
		]);
		const transcription = new SuccessfulTranscriptionProvider(outcome);
		const service = createSessionProcessingServiceApi({ transcription });

		const result = await service.runTranscriptionStep(transcriptionCommand());

		expect(result).toStrictEqual({
			ok: true,
			transcript: outcome
		});
		expect(transcription.requests).toStrictEqual([
			expect.objectContaining({
				rawAudio: expect.objectContaining({ referenceId: 'raw-audio-001' }),
				vocabularyContext: {
					primaryLanguage: 'fr',
					preferredVocabulary: [{ text: 'Barovie' }]
				}
			})
		]);
	});

	it('keeps transcript availability when no reliable speaker labels exist', () => {
		const outcome = transcriptOutcome([
			{
				startOffsetSeconds: 0,
				endOffsetSeconds: 4.5,
				text: 'We reached the old bridge before dawn.'
			},
			{
				startOffsetSeconds: 4.5,
				endOffsetSeconds: 8,
				text: 'The ravens circled above the road.'
			}
		]);

		expect(outcome.speakerLabelState).toBe('unavailable');
		expect(outcome.segments).toStrictEqual([
			expect.objectContaining({ text: 'We reached the old bridge before dawn.' }),
			expect.objectContaining({ text: 'The ravens circled above the road.' })
		]);
	});

	it('rejects empty transcript outcomes', () => {
		expect(() => transcriptOutcome([])).toThrow(InvalidSessionProcessingValueError);
		expect(() =>
			transcriptOutcome([
				{
					startOffsetSeconds: 0,
					endOffsetSeconds: 1,
					text: '   '
				}
			])
		).toThrow(InvalidSessionProcessingValueError);
	});
});

function transcriptOutcome(
	segments: Parameters<typeof draftTranscriptOutcome>[0]['segments']
): DraftTranscriptOutcome {
	return draftTranscriptOutcome({
		jobId: processingJobId('processing-job-001'),
		attemptId: processingAttemptId('processing-attempt-001'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		transcriptReferenceId: transcriptDraftReferenceId('transcript-draft-001'),
		sourceRawAudioReferenceId: 'raw-audio-001',
		language: 'fr',
		producedAt: '2026-06-12T15:00:00.000Z',
		segments
	});
}

function transcriptionCommand(): RunTranscriptionStepCommand {
	return {
		jobId: processingJobId('processing-job-001'),
		attemptId: processingAttemptId('processing-attempt-001'),
		campaignId: campaignId('campaign-m001'),
		sessionId: campaignSessionId('session-001'),
		rawAudio: {
			referenceId: 'raw-audio-001',
			storageKey: 'private/campaign-m001/session-001/audio.webm',
			fileName: 'session-001.webm',
			contentType: 'audio/webm',
			sizeBytes: 256_000_000,
			durationSeconds: 14_400
		},
		vocabularyContext: {
			primaryLanguage: 'fr',
			preferredVocabulary: [{ text: 'Barovie' }]
		}
	};
}
