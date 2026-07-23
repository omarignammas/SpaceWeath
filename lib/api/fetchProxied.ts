const TIMEOUT_MS = 10_000;

export type ProxiedFetchResult<T> = { ok: true; data: T } | { ok: false; status: number };

/**
 * Shared fetch wrapper for the hazard-data proxy routes. A plain `fetch()`
 * throws on network/DNS failures (e.g. ENOTFOUND) rather than rejecting with
 * a normal HTTP error — left uncaught, Next.js logs that as a raw unhandled
 * exception and returns a generic 500. This normalizes all three failure
 * modes (network error, non-OK status, invalid JSON) into one clean result.
 */
export async function fetchProxied<T = unknown>(
  url: string | URL,
  revalidateSeconds: number,
): Promise<ProxiedFetchResult<T>> {
  let res: Response;
  try {
    res = await fetch(url, {
      next: { revalidate: revalidateSeconds },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    console.error(`Proxied fetch failed for ${url}:`, error instanceof Error ? error.message : error);
    return { ok: false, status: 502 };
  }

  if (!res.ok) {
    console.error(`Proxied fetch got ${res.status} for ${url}`);
    return { ok: false, status: 502 };
  }

  try {
    return { ok: true, data: (await res.json()) as T };
  } catch (error) {
    console.error(`Proxied fetch returned invalid JSON for ${url}:`, error instanceof Error ? error.message : error);
    return { ok: false, status: 502 };
  }
}
