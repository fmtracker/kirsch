/** Calls one of this site's own endpoints from a page. An error's message is fit to show. */
export async function call(method: string, path: string, body?: unknown): Promise<unknown> {
  const response = await fetch(path, {
    method,
    headers: body === undefined ? {} : { "content-type": "application/json" },
    body: body === undefined ? null : JSON.stringify(body),
  }).catch(() => null);
  if (!response) throw new Error("Could not reach fmtracker");
  if (response.status === 204) return null;
  const answer = (await response.json().catch(() => null)) as { message?: string } | null;
  if (!response.ok) throw new Error(answer?.message ?? "Something broke on our side");
  return answer;
}

export const messageOf = (cause: unknown) =>
  cause instanceof Error ? cause.message : "Something broke on our side";
