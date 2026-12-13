import { NextResponse } from 'next/server';
import { checkDatabaseConnection } from '@/lib/db/client';
import { APP_VERSION } from '@/lib/constants';

export async function GET() {
  const dbOk = await checkDatabaseConnection().catch(() => false);

  return NextResponse.json(
    {
      status: dbOk ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      version: APP_VERSION,
      uptime: Math.floor(process.uptime()),
      checks: {
        database: dbOk ? 'ok' : 'error',
      },
    },
    {
      status: dbOk ? 200 : 503,
      headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' },
    },
  );
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
