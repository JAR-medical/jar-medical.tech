// Settings of the Christmas page. Plain file, so it can be changed without a rebuild.
window.JAR_XMAS = {
  // Same project and public key as dashboard.jar-medical.tech (js/config.js there).
  SUPABASE_URL: "https://kocfxyrqajrleihfbevq.supabase.co",
  SUPABASE_KEY: "sb_publishable_cJxJTjEmeBrrjnh9lu7ABA_Ps0wzLYz",
  // Read-only function: says what a code is worth, in euro cents.
  VALUE_FUNCTION: "gift_code_value",
  // The line under the big number.
  CREDITS_PER_EURO: 10,
  // Page of the speech model. As soon as an address stands here, the last picture links to it.
  MODEL_URL: "",
  // What a code pays for in the dashboard ("EU-DSGVO-API" in the Freicodes app): names and the price of an hour in euro
  // cents, as in the dashboard. Empty ([]): the last picture names no model. It says that the dashboard shows which of them are available.
  MODELS: [
    { name: "JAR hypo", cents: 19, de: "Unser kleines Modell, für Aufnahmen in guter Qualität.", en: "Our small model, for recordings of good quality." },
    { name: "JAR hyper", cents: 39, de: "Unser größtes und genauestes Modell.", en: "Our largest and most accurate model." },
  ],
  // Product page of the dictation app. Shown if the code pays for it ("JAR Compute"): small next to the dashboard, or
  // as the second button if the code is for the app only. Without an address there is no link.
  AURIS_URL: "https://jar-medical.tech/auris/",
  // What an hour costs where no model is named, in euro cents. Turns the value into hours.
  CENTS_PER_HOUR: 19,
  DASHBOARD: "https://dashboard.jar-medical.tech/",
  // Folder with the film; may also be a full address, e.g. https://jar-weihnachten.pages.dev/media/
  MEDIA: "https://jar-weihnachten.pages.dev/v2/",
};
