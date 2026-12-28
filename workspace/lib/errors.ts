export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly blockers?: string[];

  constructor(status: number, code: string, message: string, blockers?: string[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.blockers = blockers;
  }
}
