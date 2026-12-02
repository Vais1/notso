import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import type { ZodType } from 'zod'
import type { AppEnv } from '../middleware/workspace'
import { ApiError } from '../lib/errors'
import { createBody, listQuery, noteIdParam, updateBody } from '../schemas/note.schema'
import { createNote, deleteNote, getNote, listNotes, makeDb, updateNote } from '../services/notes.service'

type Target = 'json' | 'query' | 'param'

/** Turns Zod failures into the API's single error shape. */
const validate = <S extends ZodType>(target: Target, schema: S) =>
  zValidator(target, schema, (result) => {
    if (result.success) return
    const fields: Record<string, string> = {}
    for (const issue of result.error.issues) fields[issue.path.join('.') || target] ??= issue.message
    const message = Object.values(fields)[0] ?? 'Invalid request.'
    throw new ApiError('VALIDATION_ERROR', message, { fields })
  })

export const notesRoutes = new Hono<AppEnv>()
  .get('/', validate('query', listQuery), async (c) => {
    const { q } = c.req.valid('query')
    return c.json({ data: await listNotes(makeDb(c.env.DB), c.var.ownerId, q) })
  })
  .post('/', validate('json', createBody), async (c) => {
    const note = await createNote(makeDb(c.env.DB), c.var.ownerId, c.req.valid('json'))
    return c.json({ data: note }, 201)
  })
  .get('/:id', validate('param', noteIdParam), async (c) => {
    const { id } = c.req.valid('param')
    return c.json({ data: await getNote(makeDb(c.env.DB), c.var.ownerId, id) })
  })
  .patch('/:id', validate('param', noteIdParam), validate('json', updateBody), async (c) => {
    const { id } = c.req.valid('param')
    return c.json({ data: await updateNote(makeDb(c.env.DB), c.var.ownerId, id, c.req.valid('json')) })
  })
  .delete('/:id', validate('param', noteIdParam), async (c) => {
    const { id } = c.req.valid('param')
    await deleteNote(makeDb(c.env.DB), c.var.ownerId, id)
    return c.body(null, 204)
  })
