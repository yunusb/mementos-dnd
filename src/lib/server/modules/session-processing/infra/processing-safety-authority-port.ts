import { authenticatedPerson } from '$lib/modules/membership-and-access/core/domain/entities';
import { authenticatedPersonId } from '$lib/modules/membership-and-access/core/domain/value-objects';
import type { MembershipAndAccessServiceApi } from '$lib/modules/membership-and-access/core/api';
import { allowancePersonId } from '$lib/modules/session-processing/core/allowance';
import type {
	ProcessingSafetyAuthorityDecision,
	ProcessingSafetyAuthorityPort
} from '$lib/modules/session-processing/core/processing-safety.spi';
import type { ProcessingSafetyAction } from '$lib/modules/session-processing/core/processing-safety';

export interface ProcessingSafetyAuthorityRevisionVerifier {
	isCurrentProcessingSafetyAuthority(input: {
		actorPersonId: string;
		expectedGrantRevision: number;
		action: Exclude<ProcessingSafetyAction, 'inspect_processing_safety'>;
	}): Promise<boolean>;
}

export class MembershipAndAccessProcessingSafetyAuthorityAdapter
	implements ProcessingSafetyAuthorityPort, ProcessingSafetyAuthorityRevisionVerifier
{
	constructor(private readonly membershipAndAccess: MembershipAndAccessServiceApi) {}

	async resolveCurrentOperatorAuthority(query: {
		personId: ReturnType<typeof allowancePersonId> | null;
		action: ProcessingSafetyAction;
	}): Promise<ProcessingSafetyAuthorityDecision> {
		const decision = await this.membershipAndAccess.resolveOperatorAuthority({
			person:
				query.personId === null
					? null
					: authenticatedPerson(authenticatedPersonId(String(query.personId))),
			action: query.action
		});
		return decision.allowed
			? {
					allowed: true,
					actorPersonId: allowancePersonId(String(decision.authority.personId)),
					grantRevision: decision.authority.grantRevision
				}
			: { allowed: false };
	}

	async isCurrentProcessingSafetyAuthority(input: {
		actorPersonId: string;
		expectedGrantRevision: number;
		action: Exclude<ProcessingSafetyAction, 'inspect_processing_safety'>;
	}): Promise<boolean> {
		const decision = await this.resolveCurrentOperatorAuthority({
			personId: allowancePersonId(input.actorPersonId),
			action: input.action
		});
		return decision.allowed && decision.grantRevision === input.expectedGrantRevision;
	}
}
