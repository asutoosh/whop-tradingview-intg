import { NextResponse } from 'next/server';
import { getRecentLogs } from '@/lib/db';

/**
 * Admin endpoint for viewing access logs
 */

export async function GET() {
  try {
    const logs = getRecentLogs(100);

    return NextResponse.json({ logs });
  } catch (error) {
    console.error('[Admin/Logs] GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch logs' }, { status: 500 });
  }
}
