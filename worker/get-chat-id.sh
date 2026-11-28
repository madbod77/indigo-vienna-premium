#!/usr/bin/env bash
# Показує chat_id людей, які натиснули «Start» у боті. Ключ вводиться приховано і ніде не зберігається.
set -euo pipefail
read -rsp "Вставте ключ бота (BOT_TOKEN) і натисніть Enter: " TOKEN; echo
curl -fsS "https://api.telegram.org/bot${TOKEN}/getUpdates" | python3 -c '
import json, sys
data = json.load(sys.stdin)
seen = {}
for u in data.get("result", []):
    m = u.get("message") or u.get("my_chat_member") or {}
    c = m.get("chat") or {}
    if c.get("id") is not None:
        seen[c["id"]] = " ".join(x for x in [c.get("first_name"), c.get("last_name"), "@" + c["username"] if c.get("username") else None, c.get("title")] if x)
if not seen:
    print("Поки нікого: відкрийте бота в Telegram, натисніть Start і запустіть цей скрипт ще раз.")
for cid, who in seen.items():
    print(f"chat_id: {cid}   ←  {who}")
'
