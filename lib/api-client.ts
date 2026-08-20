type ApiJsonOptions<TBody> = {
  method?: string;
  body?: TBody;
  bearerToken?: string;
  allowInvalidJson?: boolean;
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
  const payload = (
    options.allowInvalidJson ? await response.json().catch(() => ({})) : await response.json()
  ) as TResponse;
  return { response, payload };
}
