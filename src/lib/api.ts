export class ApiError extends Error {
  status: number;
  configured?: boolean;
  constructor(message: string, status: number, configured?: boolean) {
    super(message);
    this.status = status;
    this.configured = configured;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {}
): Promise<T> {
  const { token, headers, ...rest } = options;
  const resp = await fetch(path, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers ?? {}),
    },
  });

  let data: unknown = null;
  try {
    data = await resp.json();
  } catch {
    data = null;
  }

  if (!resp.ok) {
    const errObj = data as { error?: string; configured?: boolean } | null;
    throw new ApiError(
      errObj?.error || `Request failed with status ${resp.status}`,
      resp.status,
      errObj?.configured
    );
  }
  return data as T;
}
