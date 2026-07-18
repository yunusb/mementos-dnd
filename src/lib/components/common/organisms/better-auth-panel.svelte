<script lang="ts">
	import { resolve } from '$app/paths';
	import { LogIn, UserPlus } from '@lucide/svelte';

	import {
		campaignEditorialTitleVariants,
		campaignKickerVariants
	} from '$lib/components/campaign-record/atoms/campaign-atom-variants';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { m } from '$lib/paraglide/messages';

	type AuthMode = 'sign_up' | 'sign_in';
	type AuthStatus = 'checking' | 'unavailable' | 'authenticated' | 'unauthenticated' | 'error';

	interface SessionProbeAuthenticated {
		status: 'authenticated';
		email?: string;
	}

	interface SessionProbeUnauthenticated {
		status: 'unauthenticated';
	}

	interface SessionProbeUnavailable {
		status: 'unavailable';
	}

	type SessionProbe =
		| SessionProbeAuthenticated
		| SessionProbeUnauthenticated
		| SessionProbeUnavailable;

	interface AuthInput {
		mode: AuthMode;
		name: string;
		email: string;
		password: string;
	}

	interface AuthResult {
		ok: boolean;
		message?: string;
	}

	interface Props {
		loadSession?: () => Promise<SessionProbe>;
		submitAuth?: (input: AuthInput) => Promise<AuthResult>;
		onAuthenticated?: () => void | Promise<void>;
		onAuthenticatedChange?: (authenticated: boolean) => void;
	}

	let {
		loadSession = loadBetterAuthSession,
		submitAuth = submitBetterAuthRequest,
		onAuthenticated,
		onAuthenticatedChange
	}: Props = $props();

	let status = $state<AuthStatus>('checking');
	let mode = $state<AuthMode>('sign_up');
	let name = $state('');
	let email = $state('');
	let password = $state('');
	let error = $state<string | null>(null);
	let pending = $state(false);
	let sessionEmail = $state<string | null>(null);

	const isSignUp = $derived(mode === 'sign_up');

	$effect(() => {
		let cancelled = false;

		async function checkSession() {
			try {
				const session = await loadSession();
				if (cancelled) {
					return;
				}

				if (session.status === 'unavailable') {
					status = 'unavailable';
					onAuthenticatedChange?.(true);
					return;
				}

				status = session.status;
				sessionEmail = session.status === 'authenticated' ? (session.email ?? null) : null;
				onAuthenticatedChange?.(session.status === 'authenticated');
			} catch {
				if (!cancelled) {
					status = 'error';
					onAuthenticatedChange?.(false);
				}
			}
		}

		checkSession();

		return () => {
			cancelled = true;
		};
	});

	function selectMode(nextMode: AuthMode) {
		mode = nextMode;
		error = null;
	}

	async function submitIdentity(event: SubmitEvent) {
		event.preventDefault();
		const normalizedName = name.trim();
		const normalizedEmail = email.trim();
		const normalizedPassword = password.trim();

		if (isSignUp && normalizedName.length === 0) {
			error = m.auth_display_name_required();
			return;
		}
		if (normalizedEmail.length === 0) {
			error = m.auth_email_required();
			return;
		}
		if (normalizedPassword.length < 8) {
			error = m.auth_password_min_length();
			return;
		}

		pending = true;
		error = null;
		try {
			const result = await submitAuth({
				mode,
				name: normalizedName,
				email: normalizedEmail,
				password: normalizedPassword
			});

			if (!result.ok) {
				error = result.message ?? m.auth_request_failed();
				return;
			}

			status = 'authenticated';
			sessionEmail = normalizedEmail;
			onAuthenticatedChange?.(true);
			await onAuthenticated?.();
		} finally {
			pending = false;
		}
	}

	async function loadBetterAuthSession(): Promise<SessionProbe> {
		const response = await fetch('/api/auth/get-session', {
			credentials: 'same-origin'
		});

		if (response.status === 404) {
			return { status: 'unavailable' };
		}

		if (!response.ok) {
			throw new Error('Better Auth session probe failed.');
		}

		const session = (await response.json()) as { user?: { email?: string } } | null;
		return session === null
			? { status: 'unauthenticated' }
			: { status: 'authenticated', email: session.user?.email };
	}

	async function submitBetterAuthRequest(input: AuthInput): Promise<AuthResult> {
		const response = await fetch(
			input.mode === 'sign_up' ? '/api/auth/sign-up/email' : '/api/auth/sign-in/email',
			{
				method: 'POST',
				credentials: 'same-origin',
				headers: {
					'content-type': 'application/json'
				},
				body: JSON.stringify({
					name: input.name,
					email: input.email,
					password: input.password
				})
			}
		);

		if (response.ok) {
			return { ok: true };
		}

		if (response.status === 401 || response.status === 403) {
			return { ok: false, message: m.auth_credentials_rejected() };
		}

		return { ok: false, message: m.auth_service_unavailable() };
	}
</script>

{#if status === 'checking'}
	<div class="border-y border-campaign-border py-3" role="status" aria-live="polite">
		<p class="flex items-center gap-3 text-sm text-muted-foreground">
			<span class="h-px w-6 bg-campaign-state-processing-content" aria-hidden="true"></span>
			<span>{m.auth_checking_identity()}</span>
		</p>
	</div>
{:else if status === 'authenticated'}
	<div
		class="flex flex-wrap items-center gap-x-3 gap-y-1 border-y border-campaign-border py-2.5 text-sm"
		role="status"
	>
		<span class="flex items-center gap-2 font-medium text-campaign-state-official-content">
			<span class="size-1.5 rounded-full bg-campaign-state-official-content" aria-hidden="true"
			></span>
			{m.auth_table_member()}
		</span>
		<span class="text-muted-foreground">
			{sessionEmail === null ? m.auth_signed_in() : m.auth_signed_in_as({ email: sessionEmail })}
		</span>
		<Button
			href={resolve('/operations/processing-safety')}
			variant="ghost"
			size="sm"
			class="ml-auto px-0 text-xs text-muted-foreground hover:bg-transparent hover:text-foreground"
		>
			{m.processing_safety_context()}
		</Button>
	</div>
{:else if status === 'unauthenticated' || status === 'error'}
	<section
		aria-labelledby="member-auth-heading"
		class="border-y border-campaign-border py-6 sm:py-7"
	>
		<div class="grid gap-6 lg:grid-cols-[minmax(0,0.72fr)_minmax(28rem,1fr)] lg:gap-12">
			<header class="max-w-lg">
				<p class={campaignKickerVariants({ class: 'mb-2' })}>{m.auth_private_access()}</p>
				<h2
					id="member-auth-heading"
					class={campaignEditorialTitleVariants({ class: 'text-2xl sm:text-3xl' })}
				>
					{m.auth_identity_heading()}
				</h2>
				<p class="mt-2 text-sm leading-6 text-muted-foreground">
					{m.auth_identity_description()}
				</p>
			</header>

			<div class="space-y-5">
				<div
					class="flex w-fit border-b border-campaign-border"
					role="group"
					aria-label={m.auth_identity_mode()}
				>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						aria-pressed={isSignUp}
						class={isSignUp
							? 'rounded-none border-b-2 border-campaign-action px-2.5 text-campaign-action shadow-none hover:bg-transparent'
							: 'rounded-none border-b-2 border-transparent px-2.5 text-muted-foreground shadow-none hover:bg-transparent'}
						onclick={() => selectMode('sign_up')}
					>
						<span>{m.auth_create_account()}</span>
					</Button>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						aria-pressed={mode === 'sign_in'}
						class={mode === 'sign_in'
							? 'rounded-none border-b-2 border-campaign-action px-2.5 text-campaign-action shadow-none hover:bg-transparent'
							: 'rounded-none border-b-2 border-transparent px-2.5 text-muted-foreground shadow-none hover:bg-transparent'}
						onclick={() => selectMode('sign_in')}
					>
						<span>{m.auth_sign_in()}</span>
					</Button>
				</div>

				<form class="grid max-w-3xl gap-3 sm:grid-cols-2" onsubmit={submitIdentity}>
					{#if isSignUp}
						<div class="space-y-2 sm:col-span-2 lg:col-span-1">
							<Label for="member-name">{m.auth_display_name()}</Label>
							<Input
								id="member-name"
								value={name}
								oninput={(event) => {
									name = event.currentTarget.value;
								}}
								autocomplete="name"
							/>
						</div>
					{/if}
					<div class="space-y-2 {isSignUp ? '' : 'sm:col-span-2 lg:col-span-1'}">
						<Label for="member-email">{m.auth_email()}</Label>
						<Input
							id="member-email"
							type="email"
							value={email}
							oninput={(event) => {
								email = event.currentTarget.value;
							}}
							autocomplete="email"
						/>
					</div>
					<div class="space-y-2 {isSignUp ? 'sm:col-span-2 lg:col-span-1' : ''}">
						<Label for="member-password">{m.auth_password()}</Label>
						<Input
							id="member-password"
							type="password"
							value={password}
							oninput={(event) => {
								password = event.currentTarget.value;
							}}
							autocomplete={isSignUp ? 'new-password' : 'current-password'}
							aria-invalid={error !== null}
							aria-describedby={error === null ? undefined : 'member-auth-error'}
						/>
					</div>
					{#if error !== null}
						<p id="member-auth-error" class="text-sm text-destructive sm:col-span-2">{error}</p>
					{/if}
					<div class="sm:col-span-2">
						<Button type="submit" disabled={pending} class="w-full sm:w-auto">
							{#if isSignUp}
								<UserPlus data-icon="inline-start" class="size-4" aria-hidden="true" />
							{:else}
								<LogIn data-icon="inline-start" class="size-4" aria-hidden="true" />
							{/if}
							<span
								>{pending
									? m.auth_submitting()
									: isSignUp
										? m.auth_create_account()
										: m.auth_sign_in()}</span
							>
						</Button>
					</div>
				</form>
			</div>
		</div>
	</section>
{/if}
