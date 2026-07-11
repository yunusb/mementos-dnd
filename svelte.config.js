import adapterNode from '@sveltejs/adapter-node';

const appBuildDir = process.env.MEMENTOS_APP_BUILD_DIR?.trim() || 'build';
const svelteKitOutDir = process.env.MEMENTOS_SVELTEKIT_OUT_DIR?.trim() || '.svelte-kit';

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
		adapter: adapterNode({ out: appBuildDir }),
		outDir: svelteKitOutDir,
		experimental: {
			remoteFunctions: true
		}
	}
};

export default config;
