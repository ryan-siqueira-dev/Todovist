export class ApiError extends Error {
  constructor(status, message, code = 'request_error') {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}
