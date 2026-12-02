const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()

/** Short, human timestamp for cards: "Just now", "12 min ago", "Yesterday", "Mar 4", "Mar 4, 2025". */
export function formatUpdated(timestamp: number, now: number = Date.now()): string {
  const diff = now - timestamp
  if (diff < MINUTE) return 'Just now'
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)} min ago`
  const date = new Date(timestamp)
  const today = new Date(now)
  if (sameDay(date, today)) return `${Math.floor(diff / HOUR)} h ago`
  if (sameDay(date, new Date(now - DAY))) return 'Yesterday'
  const sameYear = date.getFullYear() === today.getFullYear()
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) })
}

export function formatFull(timestamp: number): string {
  return new Date(timestamp).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })
}
