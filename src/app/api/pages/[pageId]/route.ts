import { NextRequest, NextResponse } from 'next/server'
import { UpdatePageSchema } from '@/types/api'
import { getPageById, updatePage, deletePage } from '@/lib/db-utils'
import { resolveUserId } from '@/lib/auth-middleware'
import { toCamelCase } from '@/lib/transform'

// GET /api/pages/[pageId]
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ pageId: string }> },
) {
  try {
    const { pageId } = await params
    const page = await getPageById(pageId)
    if (!page) return NextResponse.json({ success: false, error: 'Page not found' }, { status: 404 })
    return NextResponse.json({ success: true, data: toCamelCase(page) })
  } catch (error) {
    console.error('Error fetching page:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch page' }, { status: 500 })
  }
}

// PATCH /api/pages/[pageId]
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ pageId: string }> },
) {
  try {
    const { pageId } = await params
    const userId = await resolveUserId(req)
    if (!userId) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const page = await getPageById(pageId)
    if (!page) return NextResponse.json({ success: false, error: 'Page not found' }, { status: 404 })
    if (page.user_id !== userId) return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })

    const body = await req.json()
    const validated = UpdatePageSchema.parse(body)
    const updated = await updatePage(pageId, validated)
    return NextResponse.json({ success: true, data: toCamelCase(updated) })
  } catch (error) {
    if (error instanceof Error) return NextResponse.json({ success: false, error: error.message }, { status: 400 })
    console.error('Error updating page:', error)
    return NextResponse.json({ success: false, error: 'Failed to update page' }, { status: 500 })
  }
}

// DELETE /api/pages/[pageId]
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ pageId: string }> },
) {
  try {
    const { pageId } = await params
    const userId = await resolveUserId(req)
    if (!userId) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const page = await getPageById(pageId)
    if (!page) return NextResponse.json({ success: false, error: 'Page not found' }, { status: 404 })
    if (page.user_id !== userId) return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })

    await deletePage(pageId)
    return NextResponse.json({ success: true, message: 'Page archived successfully' })
  } catch (error) {
    console.error('Error deleting page:', error)
    return NextResponse.json({ success: false, error: 'Failed to delete page' }, { status: 500 })
  }
}
