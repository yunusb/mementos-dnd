import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vite';

export default defineConfig({
	resolve: {
		alias: {
			$lib: fileURLToPath(new URL('./src/lib', import.meta.url))
		}
	},
	build: {
		ssr: 'src/lib/server/modules/session-processing/worker-entry.ts',
		outDir: 'build-worker',
		emptyOutDir: true,
		target: 'node24',
		rollupOptions: {
			output: {
				entryFileNames: 'worker-entry.js'
			}
		}
	}
});
