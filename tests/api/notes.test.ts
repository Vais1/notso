import { describe, expect, it } from 'vitest'
import { browser, doc, json } from './helpers'

describe('workspace cookie', () => {
  it('issues an HttpOnly, SameSite cookie on first contact and reuses it', async () => {
    const b = browser()
    const first = await b.request('/api/notes')
    const setCookie = first.headers.get('Set-Cookie') ?? ''
    expect(setCookie).toContain('HttpOnly')
    expect(setCookie).toContain('SameSite=Lax')
    const cookie = b.cookie
    const second = await b.request('/api/notes')
    expect(second.headers.get('Set-Cookie')).toBeNull()
    expect(b.cookie).toBe(cookie)
  })

  it('replaces a malformed cookie instead of trusting it', async () => {
    const b = browser()
    const res = await b.request('/api/notes', { headers: { Cookie: 'sn_workspace=not-a-token' } })
    expect(res.status).toBe(200)
    expect(res.headers.get('Set-Cookie')).toContain('sn_workspace=')
  })
})

describe('create and read', () => {
  it('creates a note with defaults and derives plain text on the server', async () => {
    const b = browser()
    const { res, note } = await b.create({ title: '  Groceries  ', content: doc('Milk', 'Eggs') })
    expect(res.status).toBe(201)
    expect(note).toMatchObject({ title: 'Groceries', contentText: 'Milk Eggs', isPinned: false, version: 1 })
    expect(note.content.type).toBe('doc')
  })

  it('creates an empty untitled note when given nothing', async () => {
    const { note } = await browser().create()
    expect(note).toMatchObject({ title: '', contentText: '' })
  })

  it('gets an existing note', async () => {
    const b = browser()
    const { note } = await b.create({ title: 'Hello' })
    const res = await b.request(`/api/notes/${note.id}`)
    expect(res.status).toBe(200)
    expect((await json(res)).data.title).toBe('Hello')
  })

  it('returns 404 for a missing note and 422 for a malformed id', async () => {
    const b = browser()
    const missing = await b.request(`/api/notes/${crypto.randomUUID()}`)
    expect(missing.status).toBe(404)
    expect((await json(missing)).error.code).toBe('NOT_FOUND')
    expect((await b.request('/api/notes/nope')).status).toBe(422)
  })

  it('ignores a client-supplied contentText', async () => {
    const b = browser()
    const res = await b.request('/api/notes', { method: 'POST', json: { contentText: 'forged' } })
    expect(res.status).toBe(422)
  })
})

describe('validation', () => {
  it('rejects an over-long title with a field message', async () => {
    const res = await browser().request('/api/notes', { method: 'POST', json: { title: 'x'.repeat(121) } })
    expect(res.status).toBe(422)
    const body = await json(res)
    expect(body.error.code).toBe('VALIDATION_ERROR')
    expect(body.error.fields.title).toMatch(/120/)
  })

  it.each([
    ['unknown node', { type: 'doc', content: [{ type: 'script' }] }],
    ['unknown mark', { type: 'doc', content: [{ type: 'text', text: 'a', marks: [{ type: 'evil' }] }] }],
    ['javascript link', { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'a', marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }] }] }] }],
    ['unknown attribute', { type: 'doc', content: [{ type: 'paragraph', attrs: { onclick: 'x' } }] }],
    ['not a doc', { type: 'paragraph' }],
    ['array', []],
  ])('rejects %s', async (_name, content) => {
    const res = await browser().request('/api/notes', { method: 'POST', json: { content } })
    expect(res.status).toBe(422)
  })

  it('rejects pathologically deep content', async () => {
    let node: any = { type: 'paragraph' }
    for (let i = 0; i < 40; i++) node = { type: 'blockquote', content: [node] }
    const res = await browser().request('/api/notes', { method: 'POST', json: { content: { type: 'doc', content: [node] } } })
    expect(res.status).toBe(422)
  })

  it('rejects a body that is not JSON', async () => {
    const res = await browser().request('/api/notes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{nope' })
    expect(res.status).toBe(400)
    expect((await json(res)).error.code).toBe('MALFORMED_REQUEST')
  })

  it('rejects oversized bodies', async () => {
    const res = await browser().request('/api/notes', { method: 'POST', json: { title: 'a', content: doc('x'.repeat(500_000)) } })
    expect(res.status).toBe(413)
  })

  it('rejects an over-long search query', async () => {
    expect((await browser().request(`/api/notes?q=${'a'.repeat(101)}`)).status).toBe(422)
  })

  it('blocks cross-origin writes but allows same-origin and header-less clients', async () => {
    const res = await browser().request('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
      body: '{}',
    })
    expect(res.status).toBe(403)
    const same = await browser().request('/api/notes', { method: 'POST', headers: { Origin: 'http://localhost' }, json: {} })
    expect(same.status).toBe(201)
  })
})

describe('update', () => {
  it('updates title and content, bumping version and re-deriving text', async () => {
    const b = browser()
    const { note } = await b.create({ title: 'A', content: doc('old') })
    const res = await b.request(`/api/notes/${note.id}`, { method: 'PATCH', json: { title: 'B', content: doc('new text'), baseVersion: note.version } })
    expect(res.status).toBe(200)
    const updated = (await json(res)).data
    expect(updated).toMatchObject({ title: 'B', contentText: 'new text', version: 2 })
    expect(updated.updatedAt).toBeGreaterThanOrEqual(note.updatedAt)
  })

  it('requires baseVersion when editing title or content', async () => {
    const b = browser()
    const { note } = await b.create()
    const res = await b.request(`/api/notes/${note.id}`, { method: 'PATCH', json: { title: 'x' } })
    expect(res.status).toBe(422)
  })

  it('rejects a stale save with 409 and returns the current note', async () => {
    const b = browser()
    const { note } = await b.create({ title: 'v1' })
    await b.request(`/api/notes/${note.id}`, { method: 'PATCH', json: { title: 'v2', baseVersion: 1 } })
    const stale = await b.request(`/api/notes/${note.id}`, { method: 'PATCH', json: { title: 'stale', baseVersion: 1 } })
    expect(stale.status).toBe(409)
    const body = await json(stale)
    expect(body.error.code).toBe('CONFLICT')
    expect(body.error.current).toMatchObject({ title: 'v2', version: 2 })
    const stored = await json(await b.request(`/api/notes/${note.id}`))
    expect(stored.data.title).toBe('v2')
  })

  it('pins without changing version or updatedAt', async () => {
    const b = browser()
    const { note } = await b.create({ title: 'p' })
    const res = await b.request(`/api/notes/${note.id}`, { method: 'PATCH', json: { isPinned: true } })
    const pinned = (await json(res)).data
    expect(pinned).toMatchObject({ isPinned: true, version: note.version, updatedAt: note.updatedAt })
  })

  it('rejects an empty patch and unknown fields', async () => {
    const b = browser()
    const { note } = await b.create()
    expect((await b.request(`/api/notes/${note.id}`, { method: 'PATCH', json: {} })).status).toBe(422)
    expect((await b.request(`/api/notes/${note.id}`, { method: 'PATCH', json: { isPinned: true, ownerId: 'x' } })).status).toBe(422)
  })

  it('returns 404 when updating a missing note', async () => {
    const res = await browser().request(`/api/notes/${crypto.randomUUID()}`, { method: 'PATCH', json: { isPinned: true } })
    expect(res.status).toBe(404)
  })
})

describe('delete', () => {
  it('deletes a note, then reports it missing', async () => {
    const b = browser()
    const { note } = await b.create()
    expect((await b.request(`/api/notes/${note.id}`, { method: 'DELETE' })).status).toBe(204)
    expect((await b.request(`/api/notes/${note.id}`)).status).toBe(404)
    expect((await b.request(`/api/notes/${note.id}`, { method: 'DELETE' })).status).toBe(404)
  })
})

describe('list and search', () => {
  it('lists pinned first, then most recently edited, without full content', async () => {
    const b = browser()
    const { note: a } = await b.create({ title: 'a' })
    const { note: c } = await b.create({ title: 'c' })
    await new Promise((r) => setTimeout(r, 5))
    await b.request(`/api/notes/${a.id}`, { method: 'PATCH', json: { title: 'a2', baseVersion: 1 } })
    await b.request(`/api/notes/${c.id}`, { method: 'PATCH', json: { isPinned: true } })
    const list = (await json(await b.request('/api/notes'))).data
    expect(list.map((n: any) => n.title)).toEqual(['c', 'a2'])
    expect(list[0]).not.toHaveProperty('content')
    expect(list[0]).toHaveProperty('preview')
  })

  it('searches title and body, case-insensitively, and treats wildcards literally', async () => {
    const b = browser()
    await b.create({ title: 'Shopping', content: doc('buy oat milk') })
    await b.create({ title: 'Discount', content: doc('save 50% today') })
    await b.create({ title: 'Other', content: doc('nothing') })
    const titles = async (q: string) => (await json(await b.request(`/api/notes?q=${encodeURIComponent(q)}`))).data.map((n: any) => n.title)
    expect(await titles('SHOPP')).toEqual(['Shopping'])
    expect(await titles('oat milk')).toEqual(['Shopping'])
    expect(await titles('50%')).toEqual(['Discount'])
    expect(await titles('%')).toEqual(['Discount'])
    expect(await titles('_')).toEqual([])
    expect(await titles('zzz')).toEqual([])
    expect((await titles('')).length).toBe(3)
  })
})

describe('ownership isolation', () => {
  it('never lists, reads, edits, pins or deletes another workspace\'s notes', async () => {
    const alice = browser()
    const bob = browser()
    const { note } = await alice.create({ title: 'private', content: doc('secret') })

    expect((await json(await bob.request('/api/notes'))).data).toEqual([])
    expect((await json(await bob.request('/api/notes?q=secret'))).data).toEqual([])
    expect((await bob.request(`/api/notes/${note.id}`)).status).toBe(404)
    expect((await bob.request(`/api/notes/${note.id}`, { method: 'PATCH', json: { title: 'pwned', baseVersion: 1 } })).status).toBe(404)
    expect((await bob.request(`/api/notes/${note.id}`, { method: 'PATCH', json: { isPinned: true } })).status).toBe(404)
    expect((await bob.request(`/api/notes/${note.id}`, { method: 'DELETE' })).status).toBe(404)

    const intact = (await json(await alice.request(`/api/notes/${note.id}`))).data
    expect(intact).toMatchObject({ title: 'private', isPinned: false, version: 1 })
  })

  it('does not store the raw cookie token as the owner id', async () => {
    const { env } = await import('cloudflare:workers')
    const b = browser()
    await b.create()
    const token = b.cookie.split('=')[1]!
    const row = await env.DB.prepare('SELECT owner_id FROM notes WHERE owner_id = ?').bind(token).first()
    expect(row).toBeNull()
  })
})

describe('limits and errors', () => {
  it('caps notes per workspace', async () => {
    const b = browser()
    const { env } = await import('cloudflare:workers')
    await b.create()
    const owner = (await env.DB.prepare('SELECT owner_id AS o FROM notes ORDER BY created_at DESC LIMIT 1').first<{ o: string }>())!.o
    const stmt = env.DB.prepare('INSERT INTO notes (id, owner_id, title, content_json, content_text, is_pinned, version, created_at, updated_at) VALUES (?, ?, \'\', \'{}\', \'\', 0, 1, 1, 1)')
    await env.DB.batch(Array.from({ length: 499 }, () => stmt.bind(crypto.randomUUID(), owner)))
    const res = await b.request('/api/notes', { method: 'POST', json: {} })
    expect(res.status).toBe(409)
    expect((await json(res)).error.code).toBe('LIMIT_REACHED')
  })

  it('returns JSON 404 for unknown API paths and serves a health check', async () => {
    const b = browser()
    const res = await b.request('/api/nope')
    expect(res.status).toBe(404)
    expect((await json(res)).error.code).toBe('NOT_FOUND')
    expect((await json(await b.request('/api/health'))).data.status).toBe('ok')
    expect((await b.request('/api/health')).headers.get('Cache-Control')).toBe('no-store')
  })
})

describe('note colour', () => {
  it('defaults to "default", can be set on create and changed without bumping version or updatedAt', async () => {
    const b = browser()
    const { note: plain } = await b.create()
    expect(plain.color).toBe('default')
    const { note } = await b.create({ color: 'pink' })
    expect(note.color).toBe('pink')
    const res = await b.request(`/api/notes/${note.id}`, { method: 'PATCH', json: { color: 'teal' } })
    expect((await json(res)).data).toMatchObject({ color: 'teal', version: note.version, updatedAt: note.updatedAt })
    const list = (await json(await b.request('/api/notes'))).data
    expect(list.map((n: any) => n.color).sort()).toEqual(['default', 'teal'])
  })

  it('rejects colours outside the palette', async () => {
    const b = browser()
    expect((await b.request('/api/notes', { method: 'POST', json: { color: 'red; x' } })).status).toBe(422)
    const { note } = await b.create()
    expect((await b.request(`/api/notes/${note.id}`, { method: 'PATCH', json: { color: 'magenta' } })).status).toBe(422)
  })
})

describe('note icon', () => {
  it('defaults to none, can be set on create, and changes without bumping version', async () => {
    const b = browser()
    const { note: plain } = await b.create()
    expect(plain.icon).toBe('none')
    const { note } = await b.create({ icon: 'bulb' })
    expect(note.icon).toBe('bulb')
    const res = await b.request(`/api/notes/${note.id}`, { method: 'PATCH', json: { icon: 'star' } })
    expect((await json(res)).data).toMatchObject({ icon: 'star', version: note.version, updatedAt: note.updatedAt })
    const list = (await json(await b.request('/api/notes'))).data
    expect(list.map((n: any) => n.icon).sort()).toEqual(['none', 'star'])
  })

  it('rejects icons outside the set', async () => {
    const b = browser()
    expect((await b.request('/api/notes', { method: 'POST', json: { icon: 'skull' } })).status).toBe(422)
    const { note } = await b.create()
    expect((await b.request(`/api/notes/${note.id}`, { method: 'PATCH', json: { icon: '<script>' } })).status).toBe(422)
  })
})

describe('cookie hardening over https', () => {
  it('uses the __Host- prefix with Secure, HttpOnly, SameSite and no Domain', async () => {
    const { env } = await import('cloudflare:workers')
    const app = (await import('../../server')).default
    const res = await app.request('https://example.com/api/notes', {}, env)
    const cookie = res.headers.get('Set-Cookie') ?? ''
    expect(cookie).toMatch(/^__Host-sn_workspace=/)
    expect(cookie).toContain('Secure')
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Lax')
    expect(cookie).toContain('Path=/')
    expect(cookie).not.toContain('Domain')
  })

  it('carries a pre-prefix workspace over instead of orphaning its notes', async () => {
    const { env } = await import('cloudflare:workers')
    const app = (await import('../../server')).default
    const first = await app.request('http://localhost/api/notes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'old' }) }, env)
    const legacy = (first.headers.get('Set-Cookie') ?? '').split(';')[0]!
    const list = await app.request('https://example.com/api/notes', { headers: { Cookie: legacy } }, env)
    expect(((await list.json()) as { data: unknown[] }).data).toHaveLength(1)
    expect(list.headers.get('Set-Cookie')).toMatch(/^__Host-sn_workspace=/)
  })
})

describe('search', () => {
  it('requires every word, in any order, across title and body', async () => {
    const b = browser()
    await b.create({ title: 'Groceries', content: doc('eggs and oat milk') })
    await b.create({ title: 'Milk run', content: doc('buy bread') })
    await b.create({ title: 'Other', content: doc('nothing here') })
    const titles = async (q: string) => (await json(await b.request(`/api/notes?q=${encodeURIComponent(q)}`))).data.map((n: any) => n.title).sort()
    expect(await titles('milk eggs')).toEqual(['Groceries'])
    expect(await titles('eggs milk')).toEqual(['Groceries'])
    expect(await titles('milk')).toEqual(['Groceries', 'Milk run'])
    expect(await titles('milk bread')).toEqual(['Milk run'])
    expect(await titles('  milk   ')).toEqual(['Groceries', 'Milk run'])
    expect(await titles('milk zzz')).toEqual([])
  })

  it('shows the part of the note that matched, with an ellipsis when it is cut', async () => {
    const b = browser()
    await b.create({ title: 'Long', content: doc(`${'filler word '.repeat(40)}the needle is here ${'tail '.repeat(10)}`) })
    const [hit] = (await json(await b.request('/api/notes?q=needle'))).data
    expect(hit.preview.startsWith('…')).toBe(true)
    expect(hit.preview).toContain('needle')
    const [plain] = (await json(await b.request('/api/notes'))).data
    expect(plain.preview.startsWith('filler')).toBe(true)
  })

  it('treats wildcards in any word literally', async () => {
    const b = browser()
    await b.create({ title: 'Discount', content: doc('save 50% today') })
    await b.create({ title: 'Other', content: doc('half price') })
    expect((await json(await b.request(`/api/notes?q=${encodeURIComponent('50%')}`))).data).toHaveLength(1)
    expect((await json(await b.request(`/api/notes?q=${encodeURIComponent('%')}`))).data).toHaveLength(1)
  })
})
