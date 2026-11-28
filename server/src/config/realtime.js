import { createRealtime, rawSql } from '@neon/realtime/server';

const databaseUrl = process.env.DATABASE_URL;
const realtimeSecret = process.env.NEON_REALTIME_SECRET;

if (!databaseUrl || !realtimeSecret) {
  throw new Error('DATABASE_URL and NEON_REALTIME_SECRET are required for Neon Realtime.');
}

const database = decodeURIComponent(new URL(databaseUrl).pathname.slice(1));

if (!database) {
  throw new Error('DATABASE_URL must include a PostgreSQL database name.');
}

export const realtime = createRealtime({ secret: realtimeSecret, db: database });

export function groupActivityQuery(groupId, userId) {
  return rawSql(
    `SELECT 'expense:' || e."id"::text AS "id", e."updatedAt" AS "updatedAt"
     FROM "Expense" e
     WHERE e."groupId" = $1::uuid
       AND EXISTS (
         SELECT 1 FROM "GroupMember" gm
         WHERE gm."groupId" = e."groupId" AND gm."userId" = $2::uuid
       )
     UNION ALL
     SELECT 'settlement:' || s."id"::text AS "id", s."updatedAt" AS "updatedAt"
     FROM "Settlement" s
     WHERE s."groupId" = $1::uuid
       AND EXISTS (
         SELECT 1 FROM "GroupMember" gm
         WHERE gm."groupId" = s."groupId" AND gm."userId" = $2::uuid
       )
     ORDER BY "updatedAt" DESC`,
    [groupId, userId],
  );
}
