import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { HTTPException } from 'hono/http-exception'
import { secureHeaders } from 'hono/secure-headers'
import { LIMITS } from '@shared/note'
import { ApiError } from './lib/errors'
import { sameOrigin } from './middleware/same-origin'
import { workspace, type AppEnv } from './middleware/workspace'
import { notesRoutes } from './routes/notes'

const api = new Hono<AppEnv>()
  .use(secureHeaders({ xFrameOptions: 'DENY', contentSecurityPolicy: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } }))
  .use(sameOrigin)
  .use(
    bodyLimit({
      maxSize: LIMITS.contentJsonMax + 4096,
      onError: (c) => c.json(new ApiError('PAYLOAD_TOO_LARGE', 'This note is too large to save.').toBody(), 413),
    }),
  )
  .use(workspace)
  .use(async (c, next) => {
    await next()
    c.header('Cache-Control', 'no-store')
  })
  .get('/health', async (c) => {
    await c.env.DB.prepare('SELECT 1').first()
    return c.json({ data: { status: 'ok' } })
  })
  .route('/notes', notesRoutes)

const app = new Hono<AppEnv>()
  .route('/api', api)
  .notFound((c) => c.json(new ApiError('NOT_FOUND', 'Not found.').toBody(), 404))
  .onError((err, c) => {
    if (err instanceof ApiError) return c.json(err.toBody(), err.status)
    if (err instanceof HTTPException) {
      return c.json(new ApiError('MALFORMED_REQUEST', 'Malformed request.').toBody(), 400)
    }
    console.error('Unhandled error', err)
    return c.json(new ApiError('INTERNAL_ERROR', 'Something went wrong. Please try again.').toBody(), 500)
  })

export type AppType = typeof app
export default app
