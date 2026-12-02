import { createMiddleware } from 'hono/factory'
import { getCookie, setCookie } from 'hono/cookie'

/** Over HTTPS the cookie carries the __Host- prefix: browsers then refuse it unless it is Secure, host-only and path "/". */
export const WORKSPACE_COOKIE = 'sn_workspace'
export const HOST_COOKIE = '__Host-sn_workspace'
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/
const MAX_AGE_SECONDS = 60 * 60 * 24 * 400

export type AppEnv = { Bindings: Env; Variables: { ownerId: string } }

function newToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function ownerIdFor(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Anonymous per-browser workspace. The cookie holds a random secret the server issued;
 * the database only ever sees its SHA-256, so a leaked table cannot be replayed as a cookie.
 */
export const workspace = createMiddleware<AppEnv>(async (c, next) => {
  const secure = new URL(c.req.url).protocol === 'https:'
  const name = secure ? HOST_COOKIE : WORKSPACE_COOKIE
  const current = getCookie(c, name)
  // A workspace created before the prefix existed is carried over, not orphaned.
  const legacy = secure ? getCookie(c, WORKSPACE_COOKIE) : undefined
  const existing = [current, legacy].find((t) => t && TOKEN_PATTERN.test(t))
  const token = existing ?? newToken()
  if (current !== token) {
    setCookie(c, name, token, { httpOnly: true, secure, sameSite: 'Lax', path: '/', maxAge: MAX_AGE_SECONDS })
  }
  c.set('ownerId', await ownerIdFor(token))
  await next()
})
