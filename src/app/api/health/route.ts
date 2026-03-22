import { NextResponse } from 'next/server'
import { getDb } from '@/db'

export async function GET() {
  const dbUrl = process.env.DATABASE_URL
  let dbStatus = 'unknown'
  let dbError = null

  try {
    const db = getDb()
    await db.execute('SELECT 1 as ping' as any)
    dbStatus = 'connected'
  } catch (err) {
    dbStatus = 'error'
    dbError = err instanceof Error ? err.message : String(err)
  }

  return NextResponse.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '0.1.0',
    db: dbStatus,
    dbError,
    dbUrlSet: !!dbUrl,
    dbUrlPrefix: dbUrl ? dbUrl.slice(0, 30) + '...' : null,
  })
}
