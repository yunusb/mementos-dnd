import adapterCloudflare from '@sveltejs/adapter-cloudflare';
import adapterNode from '@sveltejs/adapter-node';

const adapter =
	process.env.SVELTEKIT_ADAPTER === 'node' ? adapterNode({ out: 'build' }) : adapterCloudflare();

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
		adapter,
		experimental: {
			remoteFunctions: true
		}
	}
};

export default config;
