import type { ApiErrorBody, ApiErrorCode, Note } from '@shared/note'

const STATUS: Record<ApiErrorCode, 400 | 403 | 404 | 409 | 413 | 422 | 500> = {
  MALFORMED_REQUEST: 400,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  LIMIT_REACHED: 409,
  PAYLOAD_TOO_LARGE: 413,
  VALIDATION_ERROR: 422,
  INTERNAL_ERROR: 500,
}

export class ApiError extends Error {
  readonly status: (typeof STATUS)[ApiErrorCode]
  constructor(
    readonly code: ApiErrorCode,
    message: string,
    readonly extra: { fields?: Record<string, string>; current?: Note } = {},
  ) {
    super(message)
    this.status = STATUS[code]
  }

  toBody(): ApiErrorBody {
    return { error: { code: this.code, message: this.message, ...this.extra } }
  }
}
