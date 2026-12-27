// Shows what a gift code is worth and leads to the dashboard, where it is redeemed.
// The page opens with /code/#c=<code>. It never redeems anything itself.
(function () {
  "use strict";
  const C = window.JAR_CODE, L = window.JAR_CODE_LOGIC;
  const $ = (id) => document.getElementById(id);
  const CODE_KEY = "jar.code"; // this tab only; assets/auris.js reads it too
  const LANG_KEY = "jar.sprache"; // the choice made in the website's menu

  const TEXT = {
    de: {
      home: "JAR Medical: zur Startseite", lang: "English",
      label: "Gutscheincode", for: "Für {name}",
      "checking.title": "Einen Moment.", "checking.lead": "Wir sehen nach, was Ihr Code wert ist.",
      "ok.title": "{euro} Guthaben, geschenkt.",
      "ok.models": "Für unsere Spracherkennung auf Deutsch. Welche Modelle schon verfügbar sind, sehen Sie im Dashboard.", "ok.plain": "Für unsere Spracherkennung auf Deutsch.",
      "ok.auris": "Zum Diktieren mit JAR Auris, unserer App für Computer und Android-Handy.",
      "used.title": "Dieser Code ist aufgebraucht.",
      "used.lead": "Er wurde so oft eingelöst, wie es geht. Haben Sie ihn selbst eingelöst, liegt das Guthaben in Ihrem Konto. Sonst fragen Sie die Person, von der Sie ihn haben.",
      "expired.title": "Dieser Code ist abgelaufen.",
      "expired.lead": "Haben Sie ihn schon eingelöst, behalten Sie Ihr Guthaben. Sonst fragen Sie die Person, von der Sie ihn haben, nach einem neuen.",
      "invalid.title": "Diesen Code gibt es nicht oder nicht mehr.",
      "invalid.lead": "Vergleichen Sie ihn noch einmal mit der Karte oder der Nachricht. Stimmt er, fragen Sie die Person, von der Sie ihn haben.",
      "broken.title": "Der Code im Link ist nicht vollständig.",
      "broken.lead": "Vielleicht wurde der Link beim Kopieren abgeschnitten. Geben Sie den Code von der Karte oder aus der Nachricht ein.",
      "offline.title": "Der Code lässt sich gerade nicht prüfen.",
      "offline.lead": "Prüfen Sie Ihre Internetverbindung und versuchen Sie es noch einmal. Sie können den Code auch gleich im Dashboard einlösen.",
      "none.title": "Haben Sie einen Gutscheincode?",
      "none.lead": "Er steht auf der Karte mit dem QR-Code oder in der Nachricht mit dem Link.",
      "form.label": "Ihr Code", "form.other": "Haben Sie noch einen Code?", "form.open": "Ansehen", "form.bad": "Das ist noch kein vollständiger Code. Er hat zwölf Zeichen nach dem JAR.",
      cta: "Anmelden und einlösen", "cta.used": "Zum Dashboard", again: "Noch einmal prüfen",
      copy: "{code} kopieren", copied: "Kopiert", "copy.failed": "Bitte abschreiben: {code}",
      credits: "{n} Credits", "credits.text": "So steht das Guthaben im Dashboard.",
      with: "{t} mit {m}", or: "oder {t} mit {m}", audio: "{t} Aufnahme", "audio.text": "Nach den Freiminuten, die jedes Konto im Monat hat.",
      dictate: "{t} diktieren", "dictate.text": "Gezählt wird nur die Zeit, in der Sie sprechen.",
      hours: "{n} Stunden", hour: "1 Stunde", minutes: "{n} Minuten",
      "steps.title": "So geht es weiter",
      "step.sign": "Anmelden", "step.sign.text": "Im J.A.R. Dashboard mit Google, GitHub oder E-\u2060Mail. Das Konto kostet nichts.",
      "step.redeem": "Einlösen", "step.redeem.text": "Ihr Code ist dort schon eingetragen. Ein Klick genügt.",
      "step.try": "Ausprobieren", "step.try.text": "Im Playground hineinsprechen oder eine Aufnahme hochladen.",
      "step.try.models": "Im Playground ein verfügbares Modell wählen, dann hineinsprechen oder eine Aufnahme hochladen.",
      "step.app": "Diktieren", "step.app.text": "JAR Auris herunterladen und mit demselben Konto anmelden.",
      "auris.too": "Das Guthaben gilt auch für JAR Auris, unsere Diktier-App. Aufnahmen mit dem allgemeinen Modell speichert sie samt Text, wenn Sie das nicht abschalten.",
      "auris.only": "JAR Auris speichert Aufnahmen mit dem allgemeinen Modell samt Text, wenn Sie das nicht abschalten.", "auris.link": "JAR Auris ansehen",
      "rules.title": "Bevor Sie anfangen",
      "rule.patients": "Keine echten Patientendaten.", "rule.patients.text": "Dafür ist unsere Spracherkennung noch nicht vollständig ausgelegt. Sie ist kein Medizinprodukt.",
      "rule.others": "Andere vorher fragen.", "rule.others.text": "Nehmen Sie nur Menschen auf, die einverstanden sind.",
      "rule.read": "Jeden Text nachlesen.", "rule.read.text": "Er kann Fehler enthalten, auch bei Zahlen und Namen.",
      "rule.age": "Unter 18?", "rule.age.text": "Dann brauchen Sie das Einverständnis Ihrer Eltern.",
      "foot.imprint": "Impressum", "foot.privacy": "Datenschutz", "foot.terms": "Nutzungsbedingungen", page: "Ihr Guthaben · J.A.R. Medical",
    },
    en: {
      home: "JAR Medical: to the home page", lang: "Deutsch",
      label: "Gift code", for: "For {name}",
      "checking.title": "One moment.", "checking.lead": "We are looking up what your code is worth.",
      "ok.title": "{euro} of credit, a gift.",
      "ok.models": "For our German speech recognition. The dashboard shows which models are already available.", "ok.plain": "For our German speech recognition.",
      "ok.auris": "For dictating with JAR Auris, our app for computers and Android phones.",
      "used.title": "This code is used up.",
      "used.lead": "It has been redeemed as often as it can be. If you redeemed it yourself, the credit is in your account. If not, ask the person who gave it to you.",
      "expired.title": "This code has expired.",
      "expired.lead": "If you have already redeemed it, you keep your credit. If not, ask the person who gave it to you for a new one.",
      "invalid.title": "This code doesn’t exist, or no longer does.",
      "invalid.lead": "Compare it with your card or message once more. If it is right, ask the person who gave it to you.",
      "broken.title": "The code in the link is not complete.",
      "broken.lead": "The link may have been cut off when it was copied. Enter the code from your card or message.",
      "offline.title": "The code can’t be checked right now.",
      "offline.lead": "Check your internet connection and try again. You can also redeem the code in the dashboard right away.",
      "none.title": "Do you have a gift code?",
      "none.lead": "You will find it on the card with the QR code or in the message with the link.",
      "form.label": "Your code", "form.other": "Do you have another code?", "form.open": "Look it up", "form.bad": "That is not a complete code yet. It has twelve characters after JAR.",
      cta: "Sign in and redeem", "cta.used": "Go to the dashboard", again: "Check again",
      copy: "Copy {code}", copied: "Copied", "copy.failed": "Please write it down: {code}",
      credits: "{n} credits", "credits.text": "This is how the dashboard shows your credit.",
      with: "{t} with {m}", or: "or {t} with {m}", audio: "{t} of audio", "audio.text": "On top of the free minutes every account has each month.",
      dictate: "{t} of dictation", "dictate.text": "Only the time you speak counts.",
      hours: "{n} hours", hour: "1 hour", minutes: "{n} minutes",
      "steps.title": "What happens next",
      "step.sign": "Sign in", "step.sign.text": "To the J.A.R. dashboard with Google, GitHub or email. The account is free.",
      "step.redeem": "Redeem", "step.redeem.text": "Your code is already filled in there. One click is enough.",
      "step.try": "Try it", "step.try.text": "Speak in the playground or upload a recording.",
      "step.try.models": "Choose an available model in the playground, then speak or upload a recording.",
      "step.app": "Dictate", "step.app.text": "Download JAR Auris and sign in with the same account.",
      "auris.too": "The credit is also valid for JAR Auris, our dictation app. It stores recordings made with the general model with their text, unless you turn that off.",
      "auris.only": "JAR Auris stores recordings made with the general model with their text, unless you turn that off.", "auris.link": "See JAR Auris",
      "rules.title": "Before you start",
      "rule.patients": "No real patient data.", "rule.patients.text": "Our speech recognition is not yet fully designed for it. It is not a medical device.",
      "rule.others": "Ask others first.", "rule.others.text": "Only record people who have agreed to it.",
      "rule.read": "Read every text again.", "rule.read.text": "It can contain mistakes, also in numbers and names.",
      "rule.age": "Under 18?", "rule.age.text": "Then you need your parents’ permission.",
      "foot.imprint": "Legal notice", "foot.privacy": "Privacy", "foot.terms": "Terms", page: "Your credit · J.A.R. Medical",
    },
  };

  /* ---- Language: ?lang, then the choice made on the website, then the browser ---- */
  const store = (area, key, value) => { try { if (value === undefined) return area().getItem(key); area().setItem(key, value); } catch { /* storage blocked */ } return null; };
  const local = () => localStorage, tab = () => sessionStorage;
  const asked = new URLSearchParams(location.search).get("lang");
  let lang = [asked, store(local, LANG_KEY)].find((x) => x === "de" || x === "en") || (/^de\b/i.test(navigator.language || "de") ? "de" : "en");
  const t = (key, values = {}) => TEXT[lang][key].replace(/\{(\w+)\}/g, (_, name) => values[name] ?? "");

  /* ---- The code: from the link, or from before in this tab. It disappears from the address bar. ---- */
  const link = L.fromHash(location.hash);
  if (link.found) history.replaceState(null, "", location.pathname + location.search);
  let code = link.found ? link.code : L.parse(store(tab, CODE_KEY));
  let gift = { status: code ? "checking" : link.found ? "broken" : "none" };
  let run = 0;

  async function ask(value) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 9000);
    try {
      const reply = await fetch(`${C.SUPABASE_URL}/rest/v1/rpc/${C.VALUE_FUNCTION}`, {
        method: "POST", headers: { apikey: C.SUPABASE_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ p_code: value }), signal: stop.signal, credentials: "omit",
      });
      return reply.ok ? L.read(await reply.json()) : { status: "offline" };
    } catch { return { status: "offline" }; } finally { clearTimeout(timer); }
  }

  async function check(value) {
    const mine = ++run;
    code = value;
    store(tab, CODE_KEY, code);
    gift = { status: "checking" };
    show();
    const [answer] = await Promise.all([ask(code), new Promise((ok) => setTimeout(ok, 500))]);
    if (mine !== run) return;
    gift = answer;
    // Only a code that works, or that couldn't be checked, is passed on to other pages.
    if (!["ok", "offline"].includes(gift.status)) try { sessionStorage.removeItem(CODE_KEY); } catch { /* storage blocked */ }
    show();
  }

  /* ---- Drawing the page ---- */
  function el(tag, text, ...children) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    node.append(...children);
    return node;
  }
  const pair = (tag, head, body) => el(tag, "", el("b", head), " ", el("span", body));
  const time = (perHour) => { const x = L.time(gift.cents, perHour); return t(x.unit, { n: x.n.toLocaleString(lang === "de" ? "de-DE" : "en-US") }); };

  function worth() {
    const rows = [[t("credits", { n: L.credits(gift.cents, lang) }), t("credits.text")]];
    if (gift.dashboard && C.MODELS.length) C.MODELS.forEach((m, i) => rows.push([t(i ? "or" : "with", { t: time(m.cents), m: m.name }), m[lang]]));
    else if (gift.dashboard) rows.push([t("audio", { t: time(C.CENTS_PER_HOUR) }), t("audio.text")]);
    else rows.push([t("dictate", { t: time(C.CENTS_PER_HOUR) }), t("dictate.text")]);
    return rows.map(([head, body]) => el("div", "", el("dt", head), el("dd", body)));
  }

  function show() {
    const s = gift.status, ok = s === "ok";
    document.documentElement.lang = lang;
    document.body.dataset.state = s;
    document.title = t("page");
    for (const node of document.querySelectorAll("[data-t]")) node.textContent = t(node.dataset.t);
    document.querySelector("[data-label]").setAttribute("aria-label", t("home"));
    $("lang").textContent = t("lang");
    $("lang").lang = lang === "de" ? "en" : "de";

    $("kicker").textContent = ok && gift.name ? t("for", { name: gift.name }) : t("label");
    $("title").textContent = t(`${s}.title`, { euro: ok ? L.euro(gift.cents, lang).replace(" ", "\u00a0") : "" });
    $("lead").textContent = !ok ? t(`${s}.lead`) : !gift.dashboard ? t("ok.auris")
      : t(C.MODELS.length ? "ok.models" : "ok.plain");

    $("form").hidden = !["none", "broken", "invalid", "expired", "used"].includes(s);
    if (!$("form").hidden) {
      const other = s === "used" || s === "expired";
      $("hint").textContent = "";
      $("form-label").textContent = t(other ? "form.other" : "form.label");
      if (other && L.parse($("code").value) === code) $("code").value = "";
      // One main button: with a used code that is the way to the account.
      $("open").className = s === "used" ? "btn btn--ghost" : "btn btn--primary";
    }

    $("go").hidden = !["ok", "used", "offline"].includes(s);
    const cta = $("cta");
    cta.firstElementChild.textContent = t(s === "used" ? "cta.used" : "cta");
    cta.href = s === "used" ? C.DASHBOARD : `${C.DASHBOARD}#c=${code}`;
    $("again").hidden = s !== "offline";
    $("copy").hidden = !ok;
    if (ok) $("copy").textContent = t("copy", { code: L.format(code) });

    $("worth").hidden = $("more").hidden = !ok;
    if (ok) {
      $("worth").replaceChildren(...worth());
      $("steps").replaceChildren(...["sign", "redeem", gift.dashboard ? "try" : "app"].map((k) => pair("li", t(`step.${k}`), t(k === "try" && C.MODELS.length ? "step.try.models" : `step.${k}.text`))));
      $("rules").replaceChildren(...["patients", "others", "read", "age"].map((k) => pair("li", t(`rule.${k}`), t(`rule.${k}.text`))));
      $("auris").hidden = !gift.auris;
      $("auris").firstElementChild.textContent = t(gift.dashboard ? "auris.too" : "auris.only");
      const auris = $("auris").querySelector("a");
      auris.textContent = t("auris.link");
      auris.href = `../auris/?lang=${lang}#c=${code}`;
    }
    dots.show(ok || s === "used" || s === "expired" ? L.euro(gift.cents, lang) : "CODE", s);
  }

  /* ---- The amount in dots, like the logo ---- */
  const GLYPHS = {
    0: "01110 10001 10001 10001 10001 10001 01110", 1: "00100 01100 00100 00100 00100 00100 01110", 2: "01110 10001 00001 00110 01000 10000 11111",
    3: "01110 10001 00001 00110 00001 10001 01110", 4: "00010 00110 01010 10010 11111 00010 00010", 5: "11111 10000 11110 00001 00001 10001 01110",
    6: "01110 10000 10000 11110 10001 10001 01110", 7: "11111 00001 00010 00100 01000 01000 01000", 8: "01110 10001 10001 01110 10001 10001 01110",
    9: "01110 10001 10001 01111 00001 00001 01110", "€": "00111 01000 11110 01000 11110 01000 00111", C: "01110 10001 10000 10000 10000 10001 01110",
    O: "01110 10001 10001 10001 10001 10001 01110", D: "11110 10001 10001 10001 10001 10001 11110", E: "11111 10000 10000 11110 10000 10000 11111",
    ",": "00 00 00 00 00 11 01", ".": "00 00 00 00 00 11 11", " ": "0 0 0 0 0 0 0",
  };
  const dots = (function () {
    const canvas = $("dots"), draw = canvas.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)");
    const ROWS = 13, TOP = 3;
    let text = "", state = "", since = 0, frame = 0, grid = null;

    /** Which dots are lit: a list per column of the field, 2 for the euro sign. */
    function layout() {
      const box = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      if (!box.width || !box.height) return null;
      canvas.width = Math.round(box.width * dpr); canvas.height = Math.round(box.height * dpr);
      const marks = [];
      for (const c of text.replace(/\u00a0/g, " ")) {
        const rows = (GLYPHS[c] || GLYPHS[" "]).split(" ");
        for (let x = 0; x < rows[0].length; x++) marks.push(rows.map((r) => (r[x] === "1" ? (c === "€" ? 2 : 1) : 0)));
        marks.push(Array(7).fill(0));
      }
      marks.pop();
      // Usually the height decides; on a narrow phone the text has to fit the width.
      const step = Math.min(canvas.height / ROWS, canvas.width / (marks.length + 3));
      const cols = Math.ceil(canvas.width / step) + 1, rows = Math.ceil(canvas.height / step) + 1;
      const left = Math.round((canvas.width / step - marks.length) / 2), top = Math.max(TOP, Math.round((canvas.height / step - 7) / 2));
      const x0 = (canvas.width - marks.length * step) / 2 - left * step + step / 2;
      return { marks, step, cols, rows, left, top, x0, y0: (canvas.height - 7 * step) / 2 - top * step + step / 2 };
    }

    const noise = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
    function paint(now) {
      frame = 0;
      if (!grid) return;
      const age = calm.matches ? 1e6 : now - since, { marks, step, cols, rows, left, top, x0, y0 } = grid;
      const checking = state === "checking" && !calm.matches, dim = !["ok", "checking"].includes(state);
      draw.clearRect(0, 0, canvas.width, canvas.height);
      for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) {
        const lit = marks[x - left]?.[y - top] || 0, seed = noise(x, y);
        // the amount comes in from the left, each dot a little earlier or later than its neighbour
        const p = lit && state !== "checking" ? Math.min(1, Math.max(0, (age - (x - left) * 22 - seed * 220) / 380)) : 0;
        const wave = checking ? Math.max(0, Math.sin(x * .34 - y * .16 - age / 260)) ** 3 : 0;
        const ease = 1 - (1 - p) ** 3, r = step * (.1 + seed * .07 + wave * .12 + ease * (.42 - .1 - seed * .07) * (1 + .22 * Math.sin(Math.PI * p)));
        draw.beginPath();
        draw.arc(x0 + x * step, y0 + y * step, r, 0, 7);
        draw.fillStyle = ease > .02 ? (dim ? "#59616a" : lit === 2 ? "#7b90ff" : "#f4f4ee") : wave > .05 ? "#5468d8" : "#2b3036";
        draw.fill();
      }
      if (checking || (!calm.matches && age < 400 + marks.length * 22 + 700)) frame = requestAnimationFrame(paint);
    }
    const start = () => { grid = layout(); if (!frame) frame = requestAnimationFrame(paint); };
    new ResizeObserver(start).observe(canvas);
    calm.addEventListener("change", start);
    return { show(next, now) { if (next === text && now === state) return; if (!(now === state)) since = performance.now(); text = next; state = now; start(); } };
  })();

  /* ---- What people can do ---- */
  $("lang").addEventListener("click", () => {
    lang = lang === "de" ? "en" : "de";
    store(local, LANG_KEY, lang);
    if (asked) history.replaceState(null, "", location.pathname);
    show();
  });
  $("again").addEventListener("click", () => check(code));
  $("form").addEventListener("submit", (event) => {
    event.preventDefault();
    const value = L.parse($("code").value);
    if (value) return check(value);
    $("hint").textContent = t("form.bad");
    $("code").focus();
  });
  $("copy").addEventListener("click", async () => {
    const button = $("copy"), text = L.format(code);
    let done = true;
    try { await navigator.clipboard.writeText(text); } catch { done = false; }
    button.textContent = done ? t("copied") : t("copy.failed", { code: text });
    if (done) setTimeout(() => { if (gift.status === "ok") button.textContent = t("copy", { code: L.format(code) }); }, 1800);
  });
  // The same page opened with another code: the browser only changes the address, so look again.
  addEventListener("hashchange", () => {
    const next = L.fromHash(location.hash);
    if (!next.found) return;
    history.replaceState(null, "", location.pathname + location.search);
    if (next.code) return check(next.code);
    run++; code = null; gift = { status: "broken" };
    $("code").value = next.text;
    show();
  });

  if (code) { $("code").value = L.format(code); check(code); } else { $("code").value = link.text; show(); }
})();
