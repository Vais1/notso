import type { ApiErrorBody, ApiErrorCode, CreateNoteInput, Note, NoteSummary, UpdateNoteInput } from '@shared/note'

export type ClientErrorCode = ApiErrorCode | 'NETWORK' | 'ABORTED'

export class ApiClientError extends Error {
  constructor(
    readonly code: ClientErrorCode,
    message: string,
    readonly status = 0,
    readonly fields?: Record<string, string>,
    readonly current?: Note,
  ) {
    super(message)
  }
}

const TIMEOUT_MS = 15_000

async function request<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const headers = new Headers(init.headers)
  let body = init.body
  if (init.json !== undefined) {
    headers.set('Content-Type', 'application/json')
    body = JSON.stringify(init.json)
  }
  const timeout = AbortSignal.timeout(TIMEOUT_MS)
  const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout

  let res: Response
  try {
    res = await fetch(`/api${path}`, { ...init, headers, body, signal, credentials: 'same-origin' })
  } catch (error) {
    if (init.signal?.aborted) throw new ApiClientError('ABORTED', 'Request cancelled.')
    const timedOut = error instanceof DOMException && error.name === 'TimeoutError'
    throw new ApiClientError('NETWORK', timedOut ? 'The server took too long to respond.' : 'Cannot reach the server. Check your connection.')
  }

  if (res.status === 204) return undefined as T
  const payload: unknown = await res.json().catch(() => null)
  if (!res.ok) {
    const error = (payload as ApiErrorBody | null)?.error
    throw new ApiClientError(error?.code ?? 'INTERNAL_ERROR', error?.message ?? 'Something went wrong. Please try again.', res.status, error?.fields, error?.current)
  }
  return (payload as { data: T }).data
}

export const notesApi = {
  list: (q: string | undefined, signal?: AbortSignal) =>
    request<NoteSummary[]>(q ? `/notes?q=${encodeURIComponent(q)}` : '/notes', { signal }),
  get: (id: string, signal?: AbortSignal) => request<Note>(`/notes/${id}`, { signal }),
  create: (input: CreateNoteInput = {}) => request<Note>('/notes', { method: 'POST', json: input }),
  update: (id: string, input: UpdateNoteInput) => request<Note>(`/notes/${id}`, { method: 'PATCH', json: input }),
  remove: (id: string) => request<void>(`/notes/${id}`, { method: 'DELETE' }),
}
