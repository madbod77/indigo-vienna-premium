// Indigo · заявки з сайту → Telegram.
// Ключ бота і chat_id живуть лише в секретах Cloudflare (BOT_TOKEN, CHAT_ID), ніколи в коді чи Git.
// POST /  JSON { name, phone, country, stage, german, english, gender?, question?, website? (пастка для ботів) }

const ALLOWED_ORIGINS = [
  "https://madbod77.github.io",
  "http://127.0.0.1:5173",
  "http://localhost:5173",
  "http://127.0.0.1:5791",
];

const LIMITS = { name: 80, phone: 24, country: 40, stage: 60, german: 40, english: 40, gender: 20, question: 600 };
const REQUIRED = ["name", "phone", "country", "stage"];

// Простий захист від повторів: не більше 5 заявок з однієї IP за 10 хвилин (у межах одного екземпляра Worker).
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const recent = new Map();

function cors(origin) {
  const allow = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...cors(origin) },
  });
}

function clean(value, max) {
  return String(value ?? "").replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "").trim().slice(0, max);
}

function tooMany(ip, now) {
  const list = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  list.push(now);
  recent.set(ip, list);
  if (recent.size > 5000) recent.clear();
  return list.length > MAX_PER_WINDOW;
}

export function buildMessage(f) {
  const lines = [
    "Нова заявка з сайту Indigo",
    "",
    `Ім’я: ${f.name}`,
    `Телефон: ${f.phone}`,
    `Країна: ${f.country}`,
    `Етап: ${f.stage}`,
    `Німецька: ${f.german || "—"}`,
    `Англійська: ${f.english || "—"}`,
  ];
  if (f.gender) lines.push(`Стать: ${f.gender}`);
  if (f.question) lines.push("", `Запитання: ${f.question}`);
  return lines.join("\n");
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") ?? "";
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
    if (request.method !== "POST") return json({ ok: false, error: "method" }, 405, origin);
    if (!ALLOWED_ORIGINS.includes(origin)) return json({ ok: false, error: "origin" }, 403, origin);
    if (!env.BOT_TOKEN || !env.CHAT_ID) return json({ ok: false, error: "not_configured" }, 503, origin);

    let data;
    try {
      const text = await request.text();
      if (text.length > 8000) return json({ ok: false, error: "too_large" }, 413, origin);
      data = JSON.parse(text);
    } catch {
      return json({ ok: false, error: "bad_json" }, 400, origin);
    }
    if (!data || typeof data !== "object") return json({ ok: false, error: "bad_json" }, 400, origin);

    // Пастка: приховане поле, яке людина не бачить. Якщо заповнене — це бот; відповідаємо «ок», нічого не шлемо.
    if (clean(data.website, 200)) return json({ ok: true }, 200, origin);

    const f = {};
    for (const [key, max] of Object.entries(LIMITS)) f[key] = clean(data[key], max);
    const missing = REQUIRED.filter((k) => !f[k]);
    if (missing.length) return json({ ok: false, error: "missing", fields: missing }, 422, origin);
    if (f.phone.replace(/\D/g, "").length < 9) return json({ ok: false, error: "phone" }, 422, origin);

    const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
    if (tooMany(ip, Date.now())) return json({ ok: false, error: "rate" }, 429, origin);

    const tg = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: env.CHAT_ID, text: buildMessage(f), disable_web_page_preview: true }),
    });
    if (!tg.ok) return json({ ok: false, error: "telegram" }, 502, origin);
    return json({ ok: true }, 200, origin);
  },
};
