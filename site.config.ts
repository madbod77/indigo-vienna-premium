// GitHub Pages repository path, derived from Vite's `base` ('' for a domain-root build used by local QA).
export const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

// Адреса Cloudflare Worker (worker/), що пересилає заявки в Telegram-бота. Порожньо — форма лише готує текст для Telegram.
export const applyUrl = "https://indigo-applications.indigo-school.workers.dev/";
