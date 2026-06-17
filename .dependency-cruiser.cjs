/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
	forbidden: [
		{
			name: 'core-not-to-framework-ui-or-infra',
			severity: 'error',
			comment: 'Bounded-context core must stay framework-free and adapter-free.',
			from: {
				path: '^src/lib/modules/[^/]+/core/'
			},
			to: {
				path: [
					'^src/lib/server/',
					'^src/lib/modules/[^/]+/adapters/',
					'^src/lib/components/',
					'^src/routes/',
					'^\\$app/',
					'^\\$env/static/private$',
					'^\\$env/dynamic/private$',
					'^@sveltejs/kit$',
					'^svelte(?:/|$)',
					'^drizzle-orm(?:/|$)',
					'^better-auth(?:/|$)',
					'^@mistralai/',
					'^wrangler$',
					'^cloudflare:'
				]
			}
		},
		{
			name: 'domain-not-to-application-service',
			severity: 'error',
			comment: 'Domain code must not depend on application services or service APIs.',
			from: {
				path: '^src/lib/modules/[^/]+/core/domain/'
			},
			to: {
				path: '^src/lib/modules/[^/]+/core/(api|service)[.]ts$'
			}
		},
		{
			name: 'remote-drivers-not-to-infra-directly',
			severity: 'error',
			comment: 'Remote functions call core APIs and server wiring, not concrete infrastructure.',
			from: {
				path: '^src/lib/modules/[^/]+/adapters/drivers/remote/'
			},
			to: {
				path: '^src/lib/server/modules/[^/]+/infra/'
			}
		},
		{
			name: 'server-not-to-ui-primitives',
			severity: 'error',
			comment: 'Server-only infrastructure must not import presentation components.',
			from: {
				path: '^src/lib/server/'
			},
			to: {
				path: '^src/lib/components/'
			}
		}
	],
	options: {
		doNotFollow: {
			path: 'node_modules'
		},
		includeOnly: '^src',
		tsConfig: {
			fileName: 'tsconfig.json'
		}
	}
};
