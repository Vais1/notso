import { describe, expect, it } from 'vitest'
import { likePattern } from '../../server/services/notes.service'

describe('likePattern', () => {
  it('escapes LIKE wildcards and the escape character', () => {
    expect(likePattern('50%')).toBe('%50\\%%')
    expect(likePattern('a_b')).toBe('%a\\_b%')
    expect(likePattern('c:\\dir')).toBe('%c:\\\\dir%')
    expect(likePattern('plain')).toBe('%plain%')
  })
})
