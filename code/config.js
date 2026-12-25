// Settings of the gift-code page. Plain file, so it can be changed without a rebuild.
// The prices and the database are the same as in weihnachten/config.js; tests/code.test.mjs compares the two.
window.JAR_CODE = {
  // Same project and public key as dashboard.jar-medical.tech (js/config.js there).
  SUPABASE_URL: "https://kocfxyrqajrleihfbevq.supabase.co",
  SUPABASE_KEY: "sb_publishable_cJxJTjEmeBrrjnh9lu7ABA_Ps0wzLYz",
  // Read-only function: says what a code is worth, in euro cents. It redeems nothing.
  VALUE_FUNCTION: "gift_code_value",
  CREDITS_PER_EURO: 10,
  // What a code pays for in the dashboard ("EU-DSGVO-API" in the Freicodes app): names and the price of an hour in euro
  // cents, as in the dashboard. Empty ([]): the page names no model. It says that the dashboard shows which of them are available.
  MODELS: [
    { name: "JAR hypo", cents: 19, de: "Unser kleines Modell, für Aufnahmen in guter Qualität.", en: "Our small model, for recordings of good quality." },
    { name: "JAR hyper", cents: 39, de: "Unser größtes und genauestes Modell.", en: "Our largest and most accurate model." },
  ],
  // What an hour costs where no model is named, in euro cents.
  CENTS_PER_HOUR: 19,
  DASHBOARD: "https://dashboard.jar-medical.tech/",
};
