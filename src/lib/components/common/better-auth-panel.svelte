<script lang="ts">
	import { LogIn, UserPlus } from '@lucide/svelte';

	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent } from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';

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
			error = 'Display name is required.';
			return;
		}
		if (normalizedEmail.length === 0) {
			error = 'Email is required.';
			return;
		}
		if (normalizedPassword.length < 8) {
			error = 'Password must be at least 8 characters.';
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
				error = result.message ?? 'Identity request failed.';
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
			return { ok: false, message: 'Email or password was not accepted.' };
		}

		return { ok: false, message: 'Identity service is unavailable.' };
	}
</script>

{#if status === 'checking'}
	<Card class="campaign-surface-dashed shadow-none ring-0">
		<CardContent>
			<p class="text-sm text-muted-foreground">Checking table member identity</p>
		</CardContent>
	</Card>
{:else if status === 'authenticated'}
	<div class="campaign-tone-official rounded-md border px-3 py-2 text-sm">
		<span class="font-medium">Table member signed in</span>{sessionEmail === null
			? ''
			: ` as ${sessionEmail}`}
	</div>
{:else if status === 'unauthenticated' || status === 'error'}
	<Card class="campaign-entry-panel shadow-none ring-0">
		<CardContent class="space-y-4">
			<div class="space-y-1">
				<h2 class="text-base font-medium">Table member identity</h2>
				<p class="text-sm leading-6 text-muted-foreground">
					Sign in before creating or opening private campaign records for the table.
				</p>
			</div>

			<div class="flex w-fit rounded-md border border-border p-1">
				<Button
					type="button"
					variant={isSignUp ? 'default' : 'ghost'}
					size="sm"
					onclick={() => selectMode('sign_up')}
				>
					<UserPlus data-icon="inline-start" class="size-4" aria-hidden="true" />
					<span>Create account</span>
				</Button>
				<Button
					type="button"
					variant={mode === 'sign_in' ? 'default' : 'ghost'}
					size="sm"
					onclick={() => selectMode('sign_in')}
				>
					<LogIn data-icon="inline-start" class="size-4" aria-hidden="true" />
					<span>Sign in</span>
				</Button>
			</div>

			<form class="grid max-w-xl gap-3" onsubmit={submitIdentity}>
				{#if isSignUp}
					<div class="space-y-2">
						<Label for="member-name">Display name</Label>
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
				<div class="space-y-2">
					<Label for="member-email">Email</Label>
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
				<div class="space-y-2">
					<Label for="member-password">Password</Label>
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
					<p id="member-auth-error" class="text-sm text-destructive">{error}</p>
				{/if}
				<Button type="submit" disabled={pending}>
					{#if isSignUp}
						<UserPlus data-icon="inline-start" class="size-4" aria-hidden="true" />
					{:else}
						<LogIn data-icon="inline-start" class="size-4" aria-hidden="true" />
					{/if}
					<span>{pending ? 'Submitting' : isSignUp ? 'Create account' : 'Sign in'}</span>
				</Button>
			</form>
		</CardContent>
	</Card>
{/if}
