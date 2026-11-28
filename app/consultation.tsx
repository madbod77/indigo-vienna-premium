// Консультація: та сама логіка й тексти; бульбашка Telegram стоїть під полями, над кнопкою (не ховається під клавіатуру).
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, ArrowUpRight, Check, Copy } from "lucide-react";
import { countries, type Country } from "./admissions";
import { applyUrl } from "@/site.config";

export function Consultation({ country }: { country: Country }) {
  const [name, setName] = useState("");
  const [destination, setDestination] = useState<string>(countries[country].name);
  const [stage, setStage] = useState("");
  const [question, setQuestion] = useState("");
  const [phone, setPhone] = useState("");
  const [german, setGerman] = useState("Не знаю");
  const [english, setEnglish] = useState("Не знаю");
  const [gender, setGender] = useState("");
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [trap, setTrap] = useState("");
  const sentPanel = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [touched, setTouched] = useState({ name: false, phone: false, stage: false });
  const nameError = touched.name && !name.trim();
  const phoneOk = phone.replace(/\D/g, "").length >= 9;
  const phoneError = touched.phone && !phoneOk;
  const stageError = touched.stage && !stage;
  const preview = useRef<HTMLDivElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const phoneInput = useRef<HTMLInputElement>(null);
  const stageInput = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    setDestination(countries[country].name);
    setDraft("");
    setStatus("idle");
    setCopied(false);
    setCopyError(false);
  }, [country]);
  async function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    setTouched({ name: true, phone: true, stage: true });
    if (!name.trim() || !phoneOk || !stage) {
      if (!name.trim()) nameInput.current?.focus();
      else if (!phoneOk) phoneInput.current?.focus();
      else stageInput.current?.focus();
      return;
    }
    const text =
      `Вітаю, Indigo! Хочу записатися на безкоштовну консультацію щодо вступу.\n\nІм’я: ${name.trim()}\nТелефон: ${phone.trim()}\nКраїна: ${destination}\nМій етап: ${stage}\nНімецька: ${german}\nАнглійська: ${english}${gender ? `\nСтать: ${gender}` : ""}${question.trim() ? `\nЗапитання: ${question.trim()}` : ""}`;
    if (applyUrl) {
      setStatus("sending");
      try {
        const response = await fetch(applyUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: name.trim(), phone: phone.trim(), country: destination, stage, german, english, gender, question: question.trim(), website: trap }),
        });
        const result = await response.json().catch(() => null);
        if (response.ok && result?.ok) {
          setStatus("sent");
          requestAnimationFrame(() => sentPanel.current?.focus());
          return;
        }
      } catch {
        // мережа чи Worker недоступні — нижче запасний шлях через Telegram
      }
      setStatus("failed");
    }
    setDraft(text);
    setCopied(false);
    setCopyError(false);
    requestAnimationFrame(() => preview.current?.focus());
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
      setCopyError(false);
    } catch {
      setCopyError(true);
    }
  }
  return (
    <section className="consultation day" id="consultation" aria-labelledby="consultation-title">
      <div className="wrap consultation-grid">
        <div className="consultation-copy">
          <p className="label">Ваш перший крок</p>
          <h2 id="consultation-title" className="h2" data-reveal><span className="w" style={{ "--d": "0ms" } as React.CSSProperties}>Спочатку</span> <span className="w" style={{ "--d": "45ms" } as React.CSSProperties}>—</span><br /><span className="h-soft"><span className="w" style={{ "--d": "90ms" } as React.CSSProperties}>просто</span> <span className="w" style={{ "--d": "135ms" } as React.CSSProperties}>розмова.</span></span></h2>
          <p className="lead">
            Запишіться на безкоштовну консультацію. Разом подумаємо: що вчити, як у вас з мовою, скільки грошей потрібно і з чого почати.
          </p>
          <ul className="consult-topics" data-blur="">
            <li>Яку країну і програму обрати</li>
            <li>Що потрібно і які документи</li>
            <li>Коли подаватися і що робити далі</li>
          </ul>
          <p className="contact-alternative">
            Зручніше поговорити?
            <a href="tel:+380506093398">+380 50 609 33 98</a>
          </p>
        </div>
        <div className="form-panel" id="consultation-form" tabIndex={-1} data-blur="">
          {status === "sent" ? (
            <div ref={sentPanel} className="draft-panel" tabIndex={-1} role="status">
              <p className="label">Готово</p>
              <h3>Заявку надіслано</h3>
              <p className="form-help">Дякуємо, {name.trim()}! Indigo отримав вашу заявку й зв’яжеться з вами за номером <span style={{ whiteSpace: "nowrap" }}>{phone.trim()}</span>.</p>
              <div className="draft-actions">
                <button type="button" onClick={() => { setStatus("idle"); setQuestion(""); requestAnimationFrame(() => nameInput.current?.focus()); }}>
                  Надіслати ще одну заявку
                </button>
              </div>
            </div>
          ) : !draft ? (
            <form onSubmit={prepare} noValidate>
              <h3>Заявка на консультацію</h3>
              <p className="form-help">Заповніть кілька полів — і надішлете заявку в Telegram.</p>
              <div className="field">
                <label htmlFor="applicant-name">Ваше ім’я</label>
                <input
                  ref={nameInput}
                  id="applicant-name"
                  name="name"
                  autoComplete="given-name"
                  enterKeyHint="next"
                  required
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={() => setTouched((value) => ({ ...value, name: true }))}
                  aria-invalid={nameError || undefined}
                  aria-describedby={nameError ? "name-error" : undefined}
                  placeholder="Як до вас звертатися?"
                />
                {nameError && <p className="field-error" id="name-error" aria-live="polite">Вкажіть, будь ласка, ваше ім’я.</p>}
              </div>
              <div className="field">
                <label htmlFor="applicant-phone">Номер телефону</label>
                <input
                  ref={phoneInput}
                  id="applicant-phone"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  enterKeyHint="next"
                  required
                  maxLength={24}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  onBlur={() => setTouched((value) => ({ ...value, phone: true }))}
                  aria-invalid={phoneError || undefined}
                  aria-describedby={phoneError ? "phone-error" : undefined}
                  placeholder="+380 …"
                />
                {phoneError && <p className="field-error" id="phone-error" aria-live="polite">Вкажіть номер телефону, щоб ми могли зв’язатися.</p>}
              </div>
              <div className="field">
                <label htmlFor="destination">Країна навчання</label>
                <select id="destination" name="country" value={destination} onChange={(e) => setDestination(e.target.value)}>
                  <option>Австрія</option>
                  <option>Німеччина</option>
                  <option>Нідерланди</option>
                  <option>Ще обираю</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="stage">Хто ви зараз</label>
                <select
                  ref={stageInput}
                  id="stage"
                  name="stage"
                  onBlur={() => setTouched((value) => ({ ...value, stage: true }))}
                  aria-invalid={stageError || undefined}
                  aria-describedby={stageError ? "stage-error" : undefined}
                  value={stage}
                  onChange={(e) => setStage(e.target.value)}
                  required
                >
                  <option value="" disabled>Оберіть варіант</option>
                  <option>Ще навчаюся у школі</option>
                  <option>Маю атестат</option>
                  <option>Навчаюся у виші</option>
                  <option>Планую магістратуру</option>
                  <option>Звертаюся як мама / тато</option>
                  <option>Інша ситуація</option>
                </select>
                {stageError && <p className="field-error" id="stage-error" aria-live="polite">Оберіть, хто ви зараз.</p>}
              </div>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="german">Німецька — приблизний рівень</label>
                  <select id="german" name="german" value={german} onChange={(e) => setGerman(e.target.value)}>
                  <option>Не знаю</option>
                  <option>Не вчив(-ла)</option>
                  <option>Початковий (A1–A2)</option>
                  <option>Середній (B1–B2)</option>
                  <option>Високий (C1–C2)</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="english">Англійська — приблизний рівень</label>
                  <select id="english" name="english" value={english} onChange={(e) => setEnglish(e.target.value)}>
                  <option>Не знаю</option>
                  <option>Не вчив(-ла)</option>
                  <option>Початковий (A1–A2)</option>
                  <option>Середній (B1–B2)</option>
                  <option>Високий (C1–C2)</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label htmlFor="gender">Стать того, хто вступає <span>Необов’язково</span></label>
                <select id="gender" name="gender" value={gender} onChange={(e) => setGender(e.target.value)}>
                  <option value="">Не вказувати</option>
                  <option>Хлопець</option>
                  <option>Дівчина</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="question">Що вас цікавить? <span>Необов’язково</span></label>
                <textarea
                  id="question"
                  name="question"
                  enterKeyHint="done"
                  rows={3}
                  maxLength={600}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Напрям, бажаний рік вступу або ваше запитання"
                />
              </div>
              <div className="tg-preview" aria-hidden="true">
                <p className="tg-head">@Natalia_Indigo · так виглядатиме ваша заявка</p>
                <p className="tg-bubble">
                  Вітаю, Indigo! Хочу записатися на безкоштовну консультацію щодо вступу.
                  <br /><br />
                  Ім’я: <mark key={"n" + name.trim()}>{name.trim() || "…"}</mark>
                  <br />
                  Телефон: <mark key={"p" + phone.trim()}>{phone.trim() || "…"}</mark>
                  <br />
                  Країна: <mark key={"d" + destination}>{destination}</mark>
                  <br />
                  Мій етап: <mark key={"s" + stage}>{stage || "…"}</mark>
                  <br />
                  Німецька: <mark key={"g" + german}>{german}</mark>
                  <br />
                  Англійська: <mark key={"e" + english}>{english}</mark>
                  {gender ? <><br />Стать: <mark>{gender}</mark></> : null}
                  {question.trim() ? <><br />Запитання: <mark>{question.trim()}</mark></> : null}
                </p>
              </div>
              <div className="trap-field" aria-hidden="true">
                <label htmlFor="website">Не заповнюйте це поле</label>
                <input id="website" name="website" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
              </div>
              <div className="submit-dock">
                <button type="submit" className="cta cta-ink form-submit" disabled={status === "sending"} aria-busy={status === "sending" || undefined}>
                  {applyUrl ? (status === "sending" ? "Надсилаємо…" : "Надіслати заявку") : "Підготувати заявку"} <ArrowRight size={19} />
                </button>
              </div>
              <p className="privacy-note">
                {applyUrl
                  ? "Після натискання заявка одразу прийде в Indigo. Нічого більше робити не треба."
                  : "Спочатку перевірте текст, потім надішліть його в Telegram @Natalia_Indigo. Сайт сам нічого не надсилає."}
              </p>
            </form>
          ) : (
            <div ref={preview} className="draft-panel" tabIndex={-1}>
              <p className="label">{status === "failed" ? "Не вдалося надіслати автоматично" : "Заявку підготовлено"}</p>
              <h3>{status === "failed" ? "Надішліть через Telegram" : "Залишилося надіслати"}</h3>
              <p className="form-help">Перевірте текст. У чаті Telegram натисніть «Надіслати», щоб Indigo отримав вашу заявку.</p>
              <label className="sr-only" htmlFor="request-preview">Текст заявки</label>
              <textarea id="request-preview" className="tg-bubble draft-text" readOnly rows={13} value={draft} />
              <a className="cta cta-ink form-submit" href={"https://t.me/Natalia_Indigo?text=" + encodeURIComponent(draft)} target="_blank" rel="noreferrer">Відкрити Telegram <ArrowUpRight size={19} /></a>
              <div className="draft-actions">
                <button type="button" onClick={() => { setDraft(""); setStatus("idle"); requestAnimationFrame(() => nameInput.current?.focus()); }}>
                  Змінити дані
                </button>
                <button type="button" onClick={copy}>
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  <span key={copied ? "c" : "n"}>{copied ? "Скопійовано" : "Скопіювати текст"}</span>
                </button>
              </div>
              <p role="status" className="privacy-note">
                {copyError
                  ? "Виділіть текст заявки вище та скопіюйте вручну."
                  : copied
                    ? "Текст скопійовано. Його можна вставити в чат @Natalia_Indigo."
                    : "Якщо текст не з’явиться в Telegram, скопіюйте його та вставте в чат."}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
