import { env } from 'cloudflare:workers'
import app from '../../server'
import type { Note } from '@shared/note'
import type { TipTapDoc } from '@shared/doc'

/** A browser stand-in: keeps the workspace cookie between requests. */
export function browser() {
  let cookie = ''
  const request = async (path: string, init: RequestInit & { json?: unknown } = {}) => {
    const headers = new Headers(init.headers)
    if (cookie) headers.set('Cookie', cookie)
    if (init.json !== undefined) {
      headers.set('Content-Type', 'application/json')
      init = { ...init, body: JSON.stringify(init.json) }
    }
    const res = await app.request(`http://localhost${path}`, { ...init, headers }, env)
    const set = res.headers.get('Set-Cookie')
    if (set) cookie = set.split(';')[0] ?? ''
    return res
  }
  return {
    request,
    get cookie() {
      return cookie
    },
    async create(body: Record<string, unknown> = {}) {
      const res = await request('/api/notes', { method: 'POST', json: body })
      return { res, note: ((await res.json()) as { data: Note }).data }
    },
  }
}

export const doc = (...paragraphs: string[]): TipTapDoc => ({
  type: 'doc',
  content: paragraphs.map((text) => ({ type: 'paragraph', content: [{ type: 'text', text }] })),
})

export const json = async <T = any>(res: Response) => (await res.json()) as T
