type Answer<T> = { ok: true; data: T } | { ok: false; error: string; field?: string };

/** Sends a form to our server. It never throws: a lost connection comes back as an error to show. */
export async function post<T>(path: string, body: unknown): Promise<Answer<T>> {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    const data = await response.json();
    return response.ok ? { ok: true, data } : { ok: false, error: data.error, field: data.field };
  } catch {
    return { ok: false, error: "This did not go through. Check your connection and try again." };
  }
}
