export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = document.cookie.split('; ').find(c => c.startsWith('csrftoken='))?.slice(10) ?? '';
  const headers = new Headers(options.headers);
  if (options.method && options.method !== 'GET') headers.set('X-CSRFToken', token);
  const response = await fetch('/api/' + path, { ...options, headers });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || 'No se pudo completar la solicitud al servidor.');
  return body as T;
}

export function enviar<T>(path: string, data: unknown) {
  return api<T>(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
}
