#!/usr/bin/env bash
# Показує chat_id людей, які натиснули «Start» у боті. Ключ вводиться приховано і ніде не зберігається.
set -uo pipefail
read -rsp "Вставте ключ бота (BOT_TOKEN) і натисніть Enter: " TOKEN; echo
TOKEN=$(printf '%s' "$TOKEN" | tr -d '[:space:]')
TOKEN=${TOKEN#bot}
if [ -z "$TOKEN" ]; then echo "Ключ порожній — вставте його (Cmd+V) і натисніть Enter. Запустіть скрипт ще раз."; exit 1; fi
case "$TOKEN" in
  *[0-9]:*) ;;
  *) echo "Це не схоже на ключ бота (має виглядати як 123456789:ABC…). Запустіть скрипт ще раз."; exit 1;;
esac
BODY=$(curl -sS "https://api.telegram.org/bot${TOKEN}/getUpdates")
printf '%s' "$BODY" | python3 -c '
import json, sys
try:
    data = json.load(sys.stdin)
except Exception:
    print("Telegram відповів незрозуміло. Перевірте інтернет і запустіть скрипт ще раз."); sys.exit(1)
if not data.get("ok"):
    code = data.get("error_code")
    if code in (401, 404):
        print("Telegram не прийняв ключ (" + str(code) + "): ключ неправильний або його замінили в @BotFather.")
    elif code == 409:
        print("У бота вже ввімкнено webhook, тому getUpdates не працює. Напишіть Claude — підкажу, як бути.")
    else:
        print("Помилка Telegram:", data.get("description"))
    sys.exit(1)
seen = {}
for u in data.get("result", []):
    m = u.get("message") or u.get("my_chat_member") or {}
    c = m.get("chat") or {}
    if c.get("id") is not None:
        seen[c["id"]] = " ".join(x for x in [c.get("first_name"), c.get("last_name"), "@" + c["username"] if c.get("username") else None, c.get("title")] if x)
if not seen:
    print("Ключ правильний, але поки нікого: відкрийте бота в Telegram, натисніть Start (або напишіть боту будь-що) і запустіть скрипт ще раз.")
for cid, who in seen.items():
    print(f"chat_id: {cid}   ←  {who}")
'
