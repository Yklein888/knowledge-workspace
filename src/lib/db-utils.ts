import { supabaseAdmin } from '@/lib/supabase'
import crypto from 'crypto'

// Pages utilities
export async function getPagesByUser(userId: string) {
  const { data, error } = await supabaseAdmin
    .from('pages')
    .select('*')
    .eq('user_id', userId)
    .eq('is_archived', false)
    .order('order', { ascending: true })
  if (error) throw new Error(error.message)
  return data
}

export async function getPageById(pageId: string) {
  const { data, error } = await supabaseAdmin
    .from('pages')
    .select('*')
    .eq('id', pageId)
    .single()
  if (error) return null
  return data
}

export async function createPage(input: {
  userId: string
  title: string
  slug: string
  icon?: string
  cover?: string
  parentId?: string
}) {
  const { data, error } = await supabaseAdmin
    .from('pages')
    .insert({
      user_id: input.userId,
      title: input.title,
      slug: input.slug,
      icon: input.icon || null,
      cover: input.cover || null,
      parent_id: input.parentId || null,
    })
    .select()
    .single()
  if (error) throw new Error(error.message)
  return data
}

export async function updatePage(pageId: string, input: Record<string, unknown>) {
  const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (input.title !== undefined) updateData.title = input.title
  if (input.slug !== undefined) updateData.slug = input.slug
  if (input.icon !== undefined) updateData.icon = input.icon
  if (input.cover !== undefined) updateData.cover = input.cover
  if (input.content !== undefined) updateData.content = input.content
  if (input.isArchived !== undefined) updateData.is_archived = input.isArchived
  if (input.order !== undefined) updateData.order = input.order

  const { data, error } = await supabaseAdmin
    .from('pages')
    .update(updateData)
    .eq('id', pageId)
    .select()
    .single()
  if (error) throw new Error(error.message)
  return data
}

export async function deletePage(pageId: string) {
  const { error } = await supabaseAdmin
    .from('pages')
    .update({ is_archived: true })
    .eq('id', pageId)
  if (error) throw new Error(error.message)
}

// Documents utilities
export async function getDocumentsByPage(pageId: string) {
  const { data, error } = await supabaseAdmin
    .from('documents')
    .select('*')
    .eq('page_id', pageId)
    .order('order', { ascending: true })
  if (error) throw new Error(error.message)
  return data
}

export async function createDocument(input: {
  pageId: string
  title: string
  content?: string
}) {
  const { data, error } = await supabaseAdmin
    .from('documents')
    .insert({
      page_id: input.pageId,
      title: input.title,
      content: input.content || null,
    })
    .select()
    .single()
  if (error) throw new Error(error.message)
  return data
}

export async function updateDocument(documentId: string, input: Record<string, unknown>) {
  const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (input.title !== undefined) updateData.title = input.title
  if (input.content !== undefined) updateData.content = input.content
  if (input.order !== undefined) updateData.order = input.order

  const { data, error } = await supabaseAdmin
    .from('documents')
    .update(updateData)
    .eq('id', documentId)
    .select()
    .single()
  if (error) throw new Error(error.message)
  return data
}

export async function deleteDocument(documentId: string) {
  const { error } = await supabaseAdmin
    .from('documents')
    .delete()
    .eq('id', documentId)
  if (error) throw new Error(error.message)
}

// Links utilities
export async function createLink(input: {
  fromPageId: string
  toPageId: string
  type?: string
}) {
  const { data, error } = await supabaseAdmin
    .from('links')
    .insert({
      from_page_id: input.fromPageId,
      to_page_id: input.toPageId,
      type: input.type || 'reference',
    })
    .select()
    .single()
  if (error) throw new Error(error.message)
  return data
}

export async function getLinksForPage(pageId: string) {
  const { data, error } = await supabaseAdmin
    .from('links')
    .select('*')
    .eq('from_page_id', pageId)
  if (error) throw new Error(error.message)
  return data
}

export async function deleteLink(linkId: string) {
  const { error } = await supabaseAdmin
    .from('links')
    .delete()
    .eq('id', linkId)
  if (error) throw new Error(error.message)
}

// Agents utilities
export async function getAgentsByUser(userId: string) {
  const { data, error } = await supabaseAdmin
    .from('agents')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data
}

export async function getAgentById(agentId: string) {
  const { data, error } = await supabaseAdmin
    .from('agents')
    .select('*')
    .eq('id', agentId)
    .single()
  if (error) return null
  return data
}

export async function createAgent(input: {
  userId: string
  name: string
  description?: string
  goal?: string
  tools?: Record<string, unknown>
  mcp?: Record<string, unknown>
  config?: Record<string, unknown>
}) {
  const { data, error } = await supabaseAdmin
    .from('agents')
    .insert({
      user_id: input.userId,
      name: input.name,
      description: input.description || null,
      goal: input.goal || null,
      tools: input.tools || {},
      mcp: input.mcp || {},
      config: input.config || {},
    })
    .select()
    .single()
  if (error) throw new Error(error.message)
  return data
}

export async function updateAgent(agentId: string, input: Record<string, unknown>) {
  const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (input.name !== undefined) updateData.name = input.name
  if (input.description !== undefined) updateData.description = input.description
  if (input.goal !== undefined) updateData.goal = input.goal
  if (input.tools !== undefined) updateData.tools = input.tools
  if (input.mcp !== undefined) updateData.mcp = input.mcp
  if (input.config !== undefined) updateData.config = input.config
  if (input.isActive !== undefined) updateData.is_active = input.isActive

  const { data, error } = await supabaseAdmin
    .from('agents')
    .update(updateData)
    .eq('id', agentId)
    .select()
    .single()
  if (error) throw new Error(error.message)
  return data
}

export async function deleteAgent(agentId: string) {
  const { error } = await supabaseAdmin
    .from('agents')
    .delete()
    .eq('id', agentId)
  if (error) throw new Error(error.message)
}

// API Tokens utilities
export async function getTokensByUser(userId: string) {
  const { data, error } = await supabaseAdmin
    .from('api_tokens')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data
}

export async function getTokenByValue(token: string) {
  const { data, error } = await supabaseAdmin
    .from('api_tokens')
    .select('*')
    .eq('token', token)
    .single()
  if (error) return null
  return data
}

export async function createApiToken(input: { userId: string; name: string; scopes?: string[] }) {
  const token = `agt_${crypto.randomBytes(32).toString('hex')}`
  const { data, error } = await supabaseAdmin
    .from('api_tokens')
    .insert({
      user_id: input.userId,
      name: input.name,
      token,
      scopes: input.scopes ?? ['read', 'write'],
    })
    .select()
    .single()
  if (error) throw new Error(error.message)
  return data
}

export async function deleteApiToken(tokenId: string, userId: string) {
  const { error } = await supabaseAdmin
    .from('api_tokens')
    .delete()
    .eq('id', tokenId)
    .eq('user_id', userId)
  if (error) throw new Error(error.message)
}
