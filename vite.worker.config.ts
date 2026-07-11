import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vite';

const workerBuildDir = process.env.MEMENTOS_WORKER_BUILD_DIR?.trim() || 'build-worker';

export default defineConfig({
	resolve: {
		alias: {
			$lib: fileURLToPath(new URL('./src/lib', import.meta.url))
		}
	},
	build: {
		ssr: 'src/lib/server/modules/session-processing/worker-entry.ts',
		outDir: workerBuildDir,
		emptyOutDir: true,
		target: 'node24',
		rollupOptions: {
			output: {
				entryFileNames: 'worker-entry.js'
			}
		}
	}
});
