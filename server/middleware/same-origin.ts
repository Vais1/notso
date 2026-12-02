import { createMiddleware } from 'hono/factory'
import { ApiError } from '../lib/errors'
import type { AppEnv } from './workspace'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

/**
 * Cross-site request forgery guard for the cookie-authenticated API. Browsers always send Origin
 * on unsafe methods, so a cross-site page is rejected; non-browser clients that send none are allowed.
 */
export const sameOrigin = createMiddleware<AppEnv>(async (c, next) => {
  const origin = c.req.header('Origin')
  if (!SAFE_METHODS.has(c.req.method) && origin && origin !== new URL(c.req.url).origin) {
    throw new ApiError('FORBIDDEN', 'Cross-site requests are not allowed.')
  }
  await next()
})
