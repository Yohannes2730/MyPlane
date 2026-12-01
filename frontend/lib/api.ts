import { z } from "zod";

export type ApiErrorCode =
  | "configuration"
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "validation"
  | "request";

export class ApiError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    public readonly status?: number,
  ) {
    super(code);
    this.name = "ApiError";
  }
}

function getApiBaseUrl(): URL {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!configured) throw new ApiError("configuration");

  try {
    const url = new URL(configured);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      throw new ApiError("configuration");
    }
    return url;
  } catch {
    throw new ApiError("configuration");
  }
}

export async function apiRequest<T>(
  path: string,
  schema: z.ZodType<T>,
  options: {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    signal?: AbortSignal;
  } = {},
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const normalizedPath = path.replace(/^\/+/, "");
  const url = new URL(normalizedPath, baseUrl.href.endsWith("/") ? baseUrl : `${baseUrl.href}/`);

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? "GET",
      credentials: "include",
      headers: options.body === undefined ? { Accept: "application/json" } : {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError("request");
  }

  if (response.status === 401) throw new ApiError("unauthorized", 401);
  if (response.status === 403) throw new ApiError("forbidden", 403);
  if (response.status === 404) throw new ApiError("not_found", 404);
  if (response.status === 400 || response.status === 422) {
    throw new ApiError("validation", response.status);
  }
  if (!response.ok) throw new ApiError("request", response.status);
  if (response.status === 204) {
    try {
      return schema.parse(undefined);
    } catch {
      throw new ApiError("request", response.status);
    }
  }

  try {
    const data: unknown = await response.json();
    return schema.parse(data);
  } catch {
    throw new ApiError("request", response.status);
  }
}

export function apiErrorMessageKey(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case "configuration":
        return "configuration";
      case "unauthorized":
        return "unauthorized";
      case "forbidden":
        return "forbidden";
      case "not_found":
        return "notFound";
      case "validation":
        return "validation";
      default:
        return "request";
    }
  }
  return "request";
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

