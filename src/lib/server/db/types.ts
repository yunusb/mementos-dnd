import type { PgDatabase } from 'drizzle-orm/pg-core';
import type { PgQueryResultHKT } from 'drizzle-orm/pg-core/session';

import type * as schema from './schema';

export type Us001DrizzleDatabase = PgDatabase<PgQueryResultHKT, typeof schema>;
