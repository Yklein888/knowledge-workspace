import { NextRequest, NextResponse } from 'next/server'
import { getAgentById, updateAgent, deleteAgent } from '@/lib/db-utils'
import { resolveUserId } from '@/lib/auth-middleware'
import { toCamelCase } from '@/lib/transform'

// GET /api/agents/[agentId]
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ agentId: string }> },
) {
  try {
    const { agentId } = await params
    const agent = await getAgentById(agentId)
    if (!agent) return NextResponse.json({ success: false, error: 'Agent not found' }, { status: 404 })
    return NextResponse.json({ success: true, data: toCamelCase(agent) })
  } catch (error) {
    console.error('Error fetching agent:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch agent' }, { status: 500 })
  }
}

// PATCH /api/agents/[agentId]
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ agentId: string }> },
) {
  try {
    const { agentId } = await params
    const userId = await resolveUserId(req)
    if (!userId) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const agent = await getAgentById(agentId)
    if (!agent) return NextResponse.json({ success: false, error: 'Agent not found' }, { status: 404 })
    if (agent.user_id !== userId) return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })

    const body = await req.json()
    const updated = await updateAgent(agentId, body)
    return NextResponse.json({ success: true, data: toCamelCase(updated) })
  } catch (error) {
    if (error instanceof Error) return NextResponse.json({ success: false, error: error.message }, { status: 400 })
    console.error('Error updating agent:', error)
    return NextResponse.json({ success: false, error: 'Failed to update agent' }, { status: 500 })
  }
}

// DELETE /api/agents/[agentId]
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ agentId: string }> },
) {
  try {
    const { agentId } = await params
    const userId = await resolveUserId(req)
    if (!userId) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const agent = await getAgentById(agentId)
    if (!agent) return NextResponse.json({ success: false, error: 'Agent not found' }, { status: 404 })
    if (agent.user_id !== userId) return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })

    await deleteAgent(agentId)
    return NextResponse.json({ success: true, message: 'Agent deleted successfully' })
  } catch (error) {
    console.error('Error deleting agent:', error)
    return NextResponse.json({ success: false, error: 'Failed to delete agent' }, { status: 500 })
  }
}
