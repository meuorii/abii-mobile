const baseUrl = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, "");

/** Files the web serves, such as badge art. Hosted photos are already absolute. */
export const assetUrl = (path: string) => (/^https?:\/\//.test(path) ? path : `${baseUrl ?? ""}${path}`);

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly data?: unknown) {
    super(message);
  }
}

export type RequestOptions = { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown; token?: string; headers?: Record<string, string>; timeout?: number };

/** Status 0 means the server was never reached. */
export async function api<T>(path: string, { method = "GET", body, token, headers, timeout = 15000 }: RequestOptions = {}): Promise<T> {
  if (!baseUrl) throw new ApiError("EXPO_PUBLIC_API_URL is not set. Add it to .env and restart Expo.", 0);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      signal: controller.signal,
      // The app uses a Bearer token only, never cookies.
      credentials: "omit",
      headers: {
        ...headers,
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = (await response.json().catch(() => null)) as (T & { message?: string; error?: string }) | null;
    if (!response.ok || !data) throw new ApiError(data?.message ?? data?.error ?? "The server sent an unexpected response.", response.status, data);
    return data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("Can't reach Abii. Check your Wi-Fi and that the server is running.", 0);
  } finally {
    clearTimeout(timer);
  }
}

export const apiBaseUrl = baseUrl;
