# Indigo · заявки → Telegram (Cloudflare Worker)

Форма сайту надсилає заявку (POST JSON) на цей Worker, а він пересилає її в Telegram-бота.
Ключ бота й chat_id зберігаються лише в секретах Cloudflare, не в коді.

1. Отримувач заявок відкриває бота в Telegram і натискає «Start».
2. `./get-chat-id.sh` — ключ вводиться приховано, скрипт показує chat_id.
3. `npx wrangler@4.159.0 login`, потім `npx wrangler@4.159.0 deploy`.
4. `npx wrangler@4.159.0 secret put BOT_TOKEN` і `npx wrangler@4.159.0 secret put CHAT_ID` (вводить власник).
5. Адресу `https://indigo-applications.<субдомен>.workers.dev/` вписати в `applyUrl` у `site.config.ts`, зібрати `npm run build:pages`.

Захист: лише запити з madbod77.github.io (і локальні адреси), пастка для ботів, обмеження довжини полів,
до 5 заявок з однієї IP за 10 хв. Якщо Worker не відповів, форма пропонує надіслати заявку через Telegram @Natalia_Indigo.
