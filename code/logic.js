// The rules of the gift-code page, without the page itself, so that tests can check them.
(function () {
  "use strict";
  const C = window.JAR_CODE;

  /** "jar-k7qm 4xpa 9trw" → "K7QM4XPA9TRW", null if it can't be a code. Same rules as in the dashboard (js/codes.js). */
  function parse(text) {
    let code = String(text ?? "").toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/[IL]/g, "1").replaceAll("O", "0");
    if (code.length === 15 && code.startsWith("JAR")) code = code.slice(3);
    return /^[0-9A-HJKMNP-TV-Z]{12}$/.test(code) ? code : null;
  }
  const format = (code) => `JAR-${code.match(/.{4}/g).join("-")}`;

  /** The code in "#c=…". found says whether the link had one at all. */
  function fromHash(hash) {
    const m = /^#c=(.+)$/.exec(hash);
    if (!m) return { found: false, code: null, text: "" };
    let text = m[1];
    try { text = decodeURIComponent(text); } catch { /* a broken link stays as it is */ }
    return { found: true, code: parse(text), text: text.slice(0, 24) };
  }

  function euro(cents, lang) {
    const digits = { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 };
    return lang === "de" ? `${(cents / 100).toLocaleString("de-DE", digits)} €` : `€${(cents / 100).toLocaleString("en-US", digits)}`;
  }
  const credits = (cents, lang) => (cents / 100 * C.CREDITS_PER_EURO).toLocaleString(lang === "de" ? "de-DE" : "en-US", { maximumFractionDigits: 1 });

  /** How long the credit lasts, rounded down: { n, unit: "hours" | "hour" | "minutes" }. */
  function time(cents, perHour) {
    const hours = Math.floor(cents / perHour);
    return hours ? { n: hours, unit: hours > 1 ? "hours" : "hour" } : { n: Math.floor(cents * 60 / perHour), unit: "minutes" };
  }

  /** The database's answer in the form the page needs. Anything unexpected counts as "can't be checked right now". */
  function read(answer) {
    if (!answer || typeof answer !== "object") return { status: "offline" };
    if (answer.status === "invalid") return { status: "invalid" };
    if (!["ok", "used", "expired"].includes(answer.status) || !(answer.euro_cents > 0)) return { status: "offline" };
    // No list means the code pays for everything. "eu" is the dashboard and its API, "compute" is JAR Auris.
    const services = Array.isArray(answer.services) ? answer.services : null;
    return {
      status: answer.status, cents: answer.euro_cents,
      name: typeof answer.name === "string" ? answer.name.trim().slice(0, 40) : "",
      dashboard: !services || services.includes("eu"), auris: !services || services.includes("compute"),
    };
  }

  window.JAR_CODE_LOGIC = { parse, format, fromHash, euro, credits, time, read };
})();
