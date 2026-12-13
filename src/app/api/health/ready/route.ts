import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { sql } from 'drizzle-orm';

/**
 * GET /api/health/ready
 *
 * Unauthenticated readiness probe. Returns 200 when PostgreSQL is reachable,
 * 503 otherwise. Ephemeral runtime state is process-local and needs no service
 * probe.
 *
 * Unlike /api/health/deep, this endpoint exposes no sensitive details —
 * just database connectivity status.
 */
export async function GET() {
  let dbStatus: 'ok' | 'error' = 'ok';
  try {
    await db.execute(sql`SELECT 1`);
  } catch {
    dbStatus = 'error';
  }

  return NextResponse.json({ db: dbStatus }, { status: dbStatus === 'ok' ? 200 : 503 });
}
