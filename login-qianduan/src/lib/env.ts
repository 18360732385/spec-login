/**
 * API 根 URL，不含尾斜杠。开发期留空则请求同源 `/api/...`，走 Vite 代理。
 */
export function getApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_BASE_URL as string | undefined;
  if (raw == null || String(raw).trim() === '') {
    return '';
  }
  return String(raw).replace(/\/$/, '');
}
