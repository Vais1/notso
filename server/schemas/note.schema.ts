import { z } from 'zod'
import { LIMITS, NOTE_COLORS, NOTE_ICONS } from '@shared/note'
import { validateDoc, type TipTapDoc } from '@shared/doc'

const title = z.string().max(LIMITS.titleMax, `Title can be at most ${LIMITS.titleMax} characters.`).transform((s) => s.trim())

const content = z
  .custom<TipTapDoc>((v) => typeof v === 'object' && v !== null, 'Content must be a document.')
  .superRefine((value, ctx) => {
    const problem = validateDoc(value)
    if (problem) ctx.addIssue({ code: 'custom', message: problem })
    else if (JSON.stringify(value).length > LIMITS.contentJsonMax) {
      ctx.addIssue({ code: 'custom', message: 'This note is too large to save.' })
    }
  })

const color = z.enum(NOTE_COLORS)
const icon = z.enum(NOTE_ICONS)

export const noteIdParam = z.object({ id: z.uuid('Invalid note id.') })

export const listQuery = z.object({
  q: z
    .string()
    .max(LIMITS.queryMax, `Search can be at most ${LIMITS.queryMax} characters.`)
    .optional()
    .transform((s) => s?.trim() || undefined),
})

export const createBody = z.strictObject({
  title: title.optional(),
  content: content.optional(),
  isPinned: z.boolean().optional(),
  color: color.optional(),
  icon: icon.optional(),
})

export const updateBody = z
  .strictObject({
    title: title.optional(),
    content: content.optional(),
    isPinned: z.boolean().optional(),
    color: color.optional(),
    icon: icon.optional(),
    baseVersion: z.number().int().min(1).optional(),
  })
  .superRefine((body, ctx) => {
    const editsContent = body.title !== undefined || body.content !== undefined
    if (!editsContent && body.isPinned === undefined && body.color === undefined && body.icon === undefined) {
      ctx.addIssue({ code: 'custom', message: 'Nothing to update.' })
    }
    if (editsContent && body.baseVersion === undefined) {
      ctx.addIssue({ code: 'custom', path: ['baseVersion'], message: 'baseVersion is required when editing title or content.' })
    }
  })
