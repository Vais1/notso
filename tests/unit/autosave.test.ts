import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Autosave, type AutosaveSnapshot, type Draft, type SaveResult } from '@/lib/autosave'
import type { Note } from '@shared/note'

const doc = (text: string) => ({ type: 'doc' as const, content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] })

function setup(save: (draft: Draft, base: number) => Promise<SaveResult>, version = 1) {
  const snapshots: AutosaveSnapshot[] = []
  const autosave = new Autosave({ version, save, onChange: (s) => snapshots.push(s), debounceMs: 700 })
  return { autosave, snapshots, statuses: () => snapshots.map((s) => s.status) }
}

const deferred = () => {
  let resolve!: (r: SaveResult) => void
  const promise = new Promise<SaveResult>((r) => (resolve = r))
  return { promise, resolve }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('Autosave', () => {
  it('debounces rapid edits into one request and reports saved only after the server confirms', async () => {
    const save = vi.fn(async (_d: Draft, base: number): Promise<SaveResult> => ({ ok: true, version: base + 1 }))
    const { autosave, statuses } = setup(save)
    autosave.edit({ title: 'a' })
    autosave.edit({ title: 'ab' })
    autosave.edit({ title: 'abc' })
    expect(statuses()).toEqual(['dirty', 'dirty', 'dirty'])
    await vi.advanceTimersByTimeAsync(699)
    expect(save).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(save).toHaveBeenCalledTimes(1)
    expect(save).toHaveBeenCalledWith({ title: 'abc' }, 1)
    expect(autosave.status).toBe('saved')
  })

  it('never has two requests in flight: edits during a save wait, carry the new version, and keep the newest text', async () => {
    const first = deferred()
    const calls: [Draft, number][] = []
    const save = vi.fn((draft: Draft, base: number) => {
      calls.push([draft, base])
      return calls.length === 1 ? first.promise : Promise.resolve<SaveResult>({ ok: true, version: base + 1 })
    })
    const { autosave } = setup(save)

    autosave.edit({ content: doc('one') })
    await vi.advanceTimersByTimeAsync(700)
    expect(autosave.status).toBe('saving')

    autosave.edit({ content: doc('two') })
    autosave.edit({ content: doc('three'), title: 'T' })
    await vi.advanceTimersByTimeAsync(2000)
    expect(save).toHaveBeenCalledTimes(1)

    first.resolve({ ok: true, version: 2 })
    await vi.advanceTimersByTimeAsync(0)
    expect(save).toHaveBeenCalledTimes(2)
    expect(calls[1]).toEqual([{ content: doc('three'), title: 'T' }, 2])
    expect(autosave.status).toBe('saved')
  })

  it('on failure keeps the unsaved text, reports an error, and retry sends it again', async () => {
    const save = vi
      .fn<(d: Draft, b: number) => Promise<SaveResult>>()
      .mockResolvedValueOnce({ ok: false, kind: 'error', message: 'Offline' })
      .mockResolvedValueOnce({ ok: true, version: 2 })
    const { autosave, snapshots } = setup(save)
    autosave.edit({ title: 'keep me' })
    await vi.advanceTimersByTimeAsync(700)
    expect(autosave.status).toBe('error')
    expect(snapshots.at(-1)?.message).toBe('Offline')

    await autosave.retry()
    expect(save).toHaveBeenLastCalledWith({ title: 'keep me' }, 1)
    expect(autosave.status).toBe('saved')
  })

  it('a failed request does not clobber a newer edit made while it was in flight', async () => {
    const first = deferred()
    const save = vi
      .fn<(d: Draft, b: number) => Promise<SaveResult>>()
      .mockReturnValueOnce(first.promise)
      .mockResolvedValueOnce({ ok: true, version: 2 })
    const { autosave } = setup(save)
    autosave.edit({ title: 'old', content: doc('old body') })
    await vi.advanceTimersByTimeAsync(700)
    autosave.edit({ title: 'new' })
    first.resolve({ ok: false, kind: 'error', message: 'x' })
    await vi.advanceTimersByTimeAsync(0)
    await autosave.retry()
    expect(save).toHaveBeenLastCalledWith({ title: 'new', content: doc('old body') }, 1)
  })

  it('a thrown save is treated as an error, not an unhandled rejection', async () => {
    const { autosave } = setup(() => Promise.reject(new Error('network down')))
    autosave.edit({ title: 'x' })
    await vi.advanceTimersByTimeAsync(700)
    expect(autosave.status).toBe('error')
  })

  it('conflict pauses saving; keepMine rebases on the server version, adopt drops local edits', async () => {
    const current = { version: 5, title: 'theirs' } as Note
    const save = vi
      .fn<(d: Draft, b: number) => Promise<SaveResult>>()
      .mockResolvedValueOnce({ ok: false, kind: 'conflict', current })
      .mockResolvedValue({ ok: true, version: 6 })
    const { autosave, snapshots } = setup(save)
    autosave.edit({ title: 'mine' })
    await vi.advanceTimersByTimeAsync(700)
    expect(autosave.status).toBe('conflict')
    expect(snapshots.at(-1)?.conflict).toBe(current)

    autosave.edit({ title: 'mine 2' })
    await vi.advanceTimersByTimeAsync(5000)
    expect(save).toHaveBeenCalledTimes(1)

    await autosave.keepMine()
    expect(save).toHaveBeenLastCalledWith({ title: 'mine 2' }, 5)
    expect(autosave.status).toBe('saved')

    const second = setup(vi.fn().mockResolvedValueOnce({ ok: false, kind: 'conflict', current }))
    second.autosave.edit({ title: 'mine' })
    await vi.advanceTimersByTimeAsync(700)
    second.autosave.adopt(current)
    expect(second.autosave.status).toBe('saved')
    expect(await second.autosave.flush()).toBe(true)
  })

  it('flush sends pending edits immediately and resolves true only when everything is saved', async () => {
    const save = vi.fn(async (_d: Draft, base: number): Promise<SaveResult> => ({ ok: true, version: base + 1 }))
    const { autosave } = setup(save)
    autosave.edit({ title: 'x' })
    expect(await autosave.flush()).toBe(true)
    expect(save).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(5000)
    expect(save).toHaveBeenCalledTimes(1)

    const failing = setup(async () => ({ ok: false, kind: 'error', message: 'no' }))
    failing.autosave.edit({ title: 'x' })
    expect(await failing.autosave.flush()).toBe(false)
  })

  it('flush waits for an in-flight request and the follow-up it triggers', async () => {
    const first = deferred()
    const save = vi.fn().mockReturnValueOnce(first.promise).mockResolvedValue({ ok: true, version: 3 })
    const { autosave } = setup(save)
    autosave.edit({ title: 'a' })
    await vi.advanceTimersByTimeAsync(700)
    autosave.edit({ title: 'b' })
    const flushed = autosave.flush()
    first.resolve({ ok: true, version: 2 })
    expect(await flushed).toBe(true)
    expect(save).toHaveBeenCalledTimes(2)
    expect(save).toHaveBeenLastCalledWith({ title: 'b' }, 2)
  })

  it('stops reporting after dispose', async () => {
    const save = vi.fn(async (): Promise<SaveResult> => ({ ok: true, version: 2 }))
    const { autosave, snapshots } = setup(save)
    autosave.edit({ title: 'x' })
    const before = snapshots.length
    autosave.dispose()
    await vi.advanceTimersByTimeAsync(5000)
    expect(save).not.toHaveBeenCalled()
    expect(snapshots.length).toBe(before)
  })
})
