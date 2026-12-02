import { useCallback, useEffect, useRef, useState } from "react";

const API = "/api";

const cache = new Map<string, unknown>();

function safeResponseDetail(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&(?:nbsp|amp|lt|gt|quot|#39);/gi, " ")
    .replace(/\bBearer\s+[^\s"'<>]+/gi, "Bearer [redacted]")
    .replace(
      /(["']?(?:access_token|refresh_token|token|password|secret|authorization)["']?\s*[:=]\s*["']?)[^"'&\s,}<]+/gi,
      "$1[redacted]"
    )
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 240);
}

function getErrorDetail(body: unknown, text: string): string {
  if (typeof body === "object" && body !== null) {
    const record = body as Record<string, unknown>;
    if (typeof record.message === "string") {
      return safeResponseDetail(record.message);
    }
    if (typeof record.error === "string") {
      return safeResponseDetail(record.error);
    }
  }
  return safeResponseDetail(text);
}

export const clearCache = () => cache.clear();

export const logout = () => {
  localStorage.removeItem("token");
  clearCache();
  window.location.assign("/login");
};

export const invalidate = (prefix: string) => {
  for (const key of Array.from(cache.keys())) {
    if (key.startsWith(prefix)) cache.delete(key);
  }
};

async function getJson<T>(path: string): Promise<T> {
  const token = localStorage.getItem("token");
  if (!token) {
    window.location.assign("/login");
    throw new Error("Please log in");
  }

  const res = await fetch(`${API}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  const text = await res.text();
  let body: unknown = null;
  let parsed = false;
  try {
    body = JSON.parse(text);
    parsed = true;
  } catch {
  }
  if (res.status === 401) {
    localStorage.removeItem("token");
    clearCache();
    window.location.assign("/login");
    throw new Error("Session expired");
  }
  if (!res.ok) {
    const detail = getErrorDetail(body, text);
    throw new Error(
      detail ? `Request failed (${res.status}): ${detail}` : `Request failed (${res.status})`
    );
  }
  if (!parsed) {
    const detail = safeResponseDetail(text);
    throw new Error(
      detail
        ? `Server returned an invalid response (${res.status}): ${detail}`
        : `Server returned an invalid response (${res.status}).`
    );
  }
  return body as unknown as T;
}

export function useApi<T>(path: string) {
  const [data, setData] = useState<T | null>(() => (cache.get(path) as T) ?? null);
  const [loading, setLoading] = useState(!cache.has(path));
  const [error, setError] = useState("");
  const currentPath = useRef(path);
  currentPath.current = path;

  const refresh = useCallback(async () => {
    try {
      const body = await getJson<T>(path);
      cache.set(path, body);
      if (currentPath.current === path) {
        setData(body);
        setError("");
      }
    } catch (err) {
      if (currentPath.current === path) setError((err as Error).message);
    } finally {
      if (currentPath.current === path) setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    setData((cache.get(path) as T) ?? null);
    setLoading(!cache.has(path));
    refresh();
  }, [path, refresh]);

  const update = (value: T) => {
    cache.set(path, value);
    setData(value);
  };

  return { data, loading, error, refresh, update };
}