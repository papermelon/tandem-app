type ApiJsonOptions<TBody> = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: TBody;
  bearerToken?: string;
};

export async function apiJson<TResponse, TBody = unknown>(
  path: string,
  options: ApiJsonOptions<TBody> = {}
) {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.bearerToken) headers.Authorization = `Bearer ${options.bearerToken}`;

  const response = await fetch(path, {
    method: options.method,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    cache: "no-store"
  });
  const payload = (await response.json().catch(() => ({}))) as TResponse;
  return { response, payload };
}
