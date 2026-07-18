<script lang="ts">
	import { tick } from 'svelte';

	import { m } from '$lib/paraglide/messages';
	import { getLocale, isLocale, type Locale } from '$lib/paraglide/runtime';
	import { requestInterfaceLocaleChange } from '$lib/i18n/locale-switch';
	import * as NativeSelect from '$lib/components/ui/native-select';

	interface Props {
		locale?: Locale;
		requestLocaleChange?: (locale: Locale) => boolean | Promise<boolean>;
	}

	let { locale = getLocale(), requestLocaleChange = requestInterfaceLocaleChange }: Props =
		$props();

	let selectedLocale = $state<Locale>('fr');
	let pending = $state(false);

	$effect(() => {
		if (!pending) {
			selectedLocale = locale;
		}
	});

	async function changeLocale(event: Event) {
		const selectElement =
			event.currentTarget instanceof HTMLSelectElement ? event.currentTarget : undefined;
		const requestedLocale = selectElement?.value;

		if (!isLocale(requestedLocale) || requestedLocale === locale) {
			selectedLocale = locale;
			return;
		}

		pending = true;
		let restoreFocus = false;
		try {
			const accepted = await requestLocaleChange(requestedLocale);
			if (!accepted) {
				selectedLocale = locale;
				restoreFocus = true;
			}
		} catch {
			selectedLocale = locale;
			restoreFocus = true;
		} finally {
			pending = false;
			if (restoreFocus) {
				await tick();
				selectElement?.focus();
			}
		}
	}
</script>

<NativeSelect.Root
	size="sm"
	class="min-w-28"
	bind:value={selectedLocale}
	aria-label={m.interface_language_label({}, { locale })}
	disabled={pending}
	onchange={changeLocale}
>
	<NativeSelect.Option value="fr">{m.language_fr_name()}</NativeSelect.Option>
	<NativeSelect.Option value="en">{m.language_en_name()}</NativeSelect.Option>
</NativeSelect.Root>
