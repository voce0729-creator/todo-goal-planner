export class AppError extends Error {
  constructor(
    readonly status: 400 | 401 | 403 | 404 | 409,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const notFound = () => new AppError(404, "NOT_FOUND", "항목을 찾을 수 없습니다.");
export const invalidLink = () => new AppError(400, "INVALID_LINK", "연결할 수 없는 목표입니다.");
