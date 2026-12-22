// Portal configuration. Both Supabase values are public by design: the
// publishable key (sb_publishable_…, or the legacy "anon" key) only grants what
// the row-level-security policies in supabase/schema.sql allow.
// Never put the secret key (sb_secret_…) or the legacy service_role key here.
//
// Leave SUPABASE_URL empty to run the portal in demo mode (data stays in this
// browser's localStorage, no real authentication). Setup: private repo
// JAR-medical/website_setup → corporate/README.md.
export const CONFIG = {
  SUPABASE_URL: "https://kocfxyrqajrleihfbevq.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_cJxJTjEmeBrrjnh9lu7ABA_Ps0wzLYz",

  // OAuth providers for the "Continue with …" buttons on the sign-in page.
  // "auto" asks Supabase which providers are switched on (Authentication → Providers),
  // so a provider appears as soon as it is enabled there. A fixed list also works.
  // Supported ids: "google", "azure" (Microsoft), "github", "apple".
  OAUTH_PROVIDERS: "auto",

  // Base URL of the public transcription API for API-key holders, not used by
  // the portal itself: keys and usage are managed on dashboard.jar-medical.tech.
  API_ENDPOINT: "",

  // Where clients send questions about access; shown in the dashboard.
  CONTACT_EMAIL: "kontakt@jar-medical.tech",

  // Base URL of the J.A.R. transcription server (WhisperX with speaker
  // diarization, reached through a Cloudflare Tunnel), e.g.
  // "https://stt.jar-medical.tech". The "Transkription" demo course POSTs the
  // recording to `${TRANSCRIPTION_ENDPOINT}/transcribe` (contract and server
  // setup in the private repo JAR-medical/website_setup). While empty, the
  // demo records and plays back locally and says that no server is connected
  // yet.
  TRANSCRIPTION_ENDPOINT: "https://stt.jar-medical.tech",

  // Demo mode only: signing in with this address gives the admin role.
  DEMO_ADMIN_EMAIL: "admin@jar-medical.tech",
};

// Local preview: on a local dev host only, `?demo=1` switches this browser tab
// to demo mode (fake accounts in localStorage) so courses can be tested without
// touching the real Supabase project; `?demo=0` switches back. Never active on
// jar-medical.tech.
function localPreview() {
  try {
    if (typeof location === "undefined") return false;
    if (!/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return false;
    const q = new URLSearchParams(location.search).get("demo");
    if (q === "1") sessionStorage.setItem("jarCorporatePreview", "1");
    if (q === "0") sessionStorage.removeItem("jarCorporatePreview");
    return sessionStorage.getItem("jarCorporatePreview") === "1";
  } catch {
    return false;
  }
}

export const IS_DEMO = localPreview() || !CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_ANON_KEY;
