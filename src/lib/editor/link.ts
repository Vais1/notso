import { isSafeHref } from '@shared/doc'

/** Turns what someone typed into a link target: web addresses, emails and phone numbers only. Returns null when unsafe. */
export function toHref(raw: string): string | null {
  const value = raw.trim()
  if (!value) return null
  let href = value
  if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) href = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? `mailto:${value}` : `https://${value}`
  return isSafeHref(href) ? href : null
}
