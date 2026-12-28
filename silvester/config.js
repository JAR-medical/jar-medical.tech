// Settings of the New Year page. Plain file, so it can be changed without a rebuild.
window.JAR_YEAR = {
  // Same project and public key as dashboard.jar-medical.tech (js/config.js there).
  SUPABASE_URL: "https://kocfxyrqajrleihfbevq.supabase.co",
  SUPABASE_KEY: "sb_publishable_cJxJTjEmeBrrjnh9lu7ABA_Ps0wzLYz",
  // Read-only function: says what a code is worth, in euro cents.
  VALUE_FUNCTION: "gift_code_value",
  // The line under the big number.
  CREDITS_PER_EURO: 10,
  // Page of the speech model. As soon as an address stands here, the last picture links to it.
  MODEL_URL: "",
  // Websites of the two models. While an address is empty, "discover more" is a placeholder that says the page is coming soon.
  HYPO_URL: "",
  HYPER_URL: "",
  // Product page of the app the credit pays for. Without an address, the last picture doesn't show what the credit is good for.
  AURIS_URL: "https://jar-medical.tech/auris/",
  // What an hour of dictation costs there, in euro cents (JAR Hypo). Turns the value into hours.
  CENTS_PER_HOUR: 19,
  DASHBOARD: "https://dashboard.jar-medical.tech/",
  // Address of the film files ("media/" for a local copy). New version of the film: new folder (v2), because browsers keep the files for a day.
  MEDIA: "https://jar-silvester.pages.dev/v1/",
};
