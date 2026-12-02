import { describe, expect, it } from 'vitest'
import { formatUpdated } from '@/lib/date'

describe('formatUpdated', () => {
  const now = new Date(2026, 5, 15, 14, 30).getTime()
  const at = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m, d, h, min).getTime()

  it.each([
    [now - 20_000, 'Just now'],
    [now - 5 * 60_000, '5 min ago'],
    [at(2026, 5, 15, 9), '5 h ago'],
    [at(2026, 5, 14, 23), 'Yesterday'],
    [at(2026, 2, 4), 'Mar 4'],
    [at(2025, 2, 4), 'Mar 4, 2025'],
  ])('%#', (timestamp, expected) => {
    expect(formatUpdated(timestamp, now)).toBe(expected)
  })
})
