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
  // Product page of the app the credit pays for. Without an address, the last picture doesn't show what the credit is good for.
  AURIS_URL: "https://jar-medical.tech/auris/",
  // What an hour of dictation costs there, in euro cents (JAR Hypo). Turns the value into hours.
  CENTS_PER_HOUR: 19,
  DASHBOARD: "https://dashboard.jar-medical.tech/",
  // Folder with the film; may also be a full address, e.g. https://jar-weihnachten.pages.dev/media/
  MEDIA: "https://jar-weihnachten.pages.dev/v2/",
};
