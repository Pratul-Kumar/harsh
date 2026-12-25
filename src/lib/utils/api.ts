import { NextResponse } from 'next/server';

export function apiError(
  message: string,
  status: 400 | 401 | 403 | 404 | 409 | 422 | 429 | 500 | 503,
  extra?: Record<string, unknown>
) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export function apiSuccess<T extends Record<string, unknown>>(
  data: T,
  status: 200 | 201 = 200
) {
  return NextResponse.json(data, { status });
}

export function logServerError(context: string, err: unknown): void {
  const message = err instanceof Error ? err.message : String(err);
  console.error(
    JSON.stringify({
      level: 'error',
      context,
      message,
      timestamp: new Date().toISOString(),
    })
  );
}
