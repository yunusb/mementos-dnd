import adapterCloudflare from '@sveltejs/adapter-cloudflare';
import adapterNode from '@sveltejs/adapter-node';

const adapterTarget = process.env.SVELTEKIT_ADAPTER ?? 'node';

function selectAdapter() {
	switch (adapterTarget) {
		case 'node':
			return adapterNode({ out: 'build' });
		case 'cloudflare':
			return adapterCloudflare();
		default:
			throw new Error(
				`Unsupported SVELTEKIT_ADAPTER "${adapterTarget}". Use "node" or "cloudflare".`
			);
	}
}

/** @type {import('@sveltejs/kit').Config} */
const config = {
	compilerOptions: {
		// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
		runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true),
		experimental: {
			async: true
		}
	},
	kit: {
		adapter: selectAdapter(),
		experimental: {
			remoteFunctions: true
		}
	}
};

export default config;
