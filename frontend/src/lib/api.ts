export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

type ApiOptions = { method?: string; data?: object | FormData; signal?: AbortSignal };
let csrfRequest: Promise<void> | null = null;

function csrfCookie() {
  return document.cookie.split('; ').find((entry) => entry.startsWith('XSRF-TOKEN='))?.slice(11);
}

async function csrfToken(refresh = false) {
  if (!csrfCookie() || refresh) {
    csrfRequest ??= fetch('/sanctum/csrf-cookie', { credentials: 'same-origin', cache: 'no-store' })
      .then((response) => {
        if (!response.ok) throw new ApiError(response.status, 'برقراری نشست انجام نشد.');
      }).finally(() => { csrfRequest = null; });
    await csrfRequest;
  }
  const token = csrfCookie();
  if (!token) throw new ApiError(419, 'کوکی نشست در دسترس نیست.');
  return decodeURIComponent(token);
}

export async function api<T>(path: string, { method = 'GET', data, signal }: ApiOptions = {}): Promise<T> {
  const headers = new Headers({ Accept: 'application/json' });
  const form = data instanceof FormData;
  if (data && !form) headers.set('Content-Type', 'application/json');
  const modifying = method !== 'GET';
  if (modifying) headers.set('X-XSRF-TOKEN', await csrfToken());
  const options: RequestInit = {
    method, headers, credentials: 'same-origin', cache: 'no-store', signal,
    body: data ? (form ? data : JSON.stringify(data)) : undefined,
  };
  const url = '/api/v1/' + path;
  let response = await fetch(url, options);
  if (response.status === 419 && modifying && !path.includes('google')) {
    headers.set('X-XSRF-TOKEN', await csrfToken(true));
    response = await fetch(url, options);
  }
  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const fields = Object.values(payload?.errors ?? {}).flat();
    const message = fields.find((field) => typeof field === 'string') ?? payload?.message;
    throw new ApiError(response.status,
      typeof message === 'string' && /[\u0600-\u06ff]/.test(message) ? message :
      ({ 401: 'برای ادامه وارد حساب شوید.', 403: 'برای این اقدام دسترسی ندارید.', 404: 'مورد درخواستی پیدا نشد.',
        419: 'نشست شما منقضی شده است.', 422: 'اطلاعات واردشده را بررسی کنید.', 429: 'کمی صبر کنید و دوباره تلاش کنید.' }[response.status]
        ?? 'ارتباط با سرور برقرار نشد.'));
  }
  return payload as T;
}

export const post = <T>(path: string, data?: object | FormData) => api<T>(path, { method: 'POST', data });
