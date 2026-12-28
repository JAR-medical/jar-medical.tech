# J.A.R. Medical website

The static site served at https://jar-medical.tech/ by GitHub Pages from the
`website` branch. It has no build step.

`/sz` (also `/sz/`) redirects to the Süddeutsche Zeitung article about the
project, preserving the article's `?reduced=true` parameter. A meta refresh
and clickable article link provide fallbacks when JavaScript is disabled.

`/modell-testen.html` and the older `/mitmachen.html` forward to the playground on
https://dashboard.jar-medical.tech/ and are `noindex`.

`/demo-video/` plays the 60-second English pitch. `/demo-video-en-180/`
plays the three-minute English pitch with chapter markers. Both include
selectable English subtitles. The German pitches are at `/demo-video-de-60/`
and `/demo-video-de-180/`. The three-minute version includes German and
English subtitles and chapter markers. The source videos are in the team Nextcloud under
Marketing Material.

`/Pitch-Deck-en/` and `/Pitch-Deck-de/` show the investor pitch deck as slide
images with a PDF download (files in `assets/pitch-deck/`, exported from the
PDFs in the team Nextcloud under Decks/Pitch Deck). These addresses are
case-sensitive. The deck pages and `/demo-video-de-60/` are `noindex` and
therefore not in the sitemap.

`/weihnachten/` is the Christmas gift page 2026: a two-minute film that ends
with the credits of a gift code. It opens with `/weihnachten/#c=<code>`, is
`noindex`, is linked from nowhere and is not in the sitemap. The value and the
name of a code come from the Supabase function `gift_code_value`; names are
set in the Freicodes app in the team Nextcloud. The film itself (about 950 MB) is not in
this repo but in the Cloudflare Pages project `jar-weihnachten`; if it cannot be
loaded, the page skips to the credits. Settings (credits per euro, link
to the transcription model) are in `weihnachten/config.js`; `app.js` is a bundle whose
source is in the team Nextcloud under 04 Code/Lokal (ohne GitHub)/Weihnachten 2026.
The last picture leads to the dashboard, where people sign in and redeem the code, and says
what the credit is good for. A code that pays for the dashboard (service `eu`) shows the hours
with the models in `MODELS`; `MODELS: []` names none. A code for the app only (service
`compute`) shows hours of dictation, from `CENTS_PER_HOUR`. `/auris/` (`AURIS_URL`) comes second.
To look at the last picture locally, open `/weihnachten/?euro=30#c=TESTK7QM4XPA` on localhost
and run `__x.start(105)` in the console; `&status=used|expired|invalid` and `&services=compute`
show the other cases.

`/silvester/` is the New Year gift page 2026, built like the Christmas page: `/silvester/#c=<code>`,
`noindex`, linked from nowhere, not in the sitemap. It shows the same endings by service, but names
the models without hours. The film (about 900 MB, a 3D film without people) is in the Cloudflare Pages
project `jar-silvester`, folder `v1`. Settings are in `silvester/config.js`; the source of `app.js` is in the team
Nextcloud under 04 Code/Lokal (ohne GitHub)/Silvester 2026. Codes created from 29 December 2026 to
7 January 2027 link to this page, older ones to `/weihnachten/`, newer ones to `/code/`. The dates are in two
places: `giftPage` in `corporate/js/pages/admin.js` and `giftPage` in the Freicodes app.

`/code/` is the gift-code page without Christmas, for the time after the film. It takes the
same link (`/code/#c=<code>`), asks the same function and leads to the dashboard. It redeems
nothing itself. It is `noindex`, is linked from nowhere and is not in the sitemap. Settings are
in `code/config.js` and have to match `weihnachten/config.js` (`tests/code.test.mjs` compares
them). The Freicodes app decides which page a card links to: `giftPage` in
`js/freicodes.js`.

`/produkte.html` lists J.A.R. Medical's products (JAR Auris, speech recognition, the dashboard/API
and the situation map) and is linked as **Produkte / Products** in the top navigation.

`/auris/` is the product page of JAR Auris, the dictation app for macOS, Windows, Linux
and Android. The download buttons point to the latest release of JAR-medical/jar-compute;
Android links to the instructions there, because no release contains an APK. The hours per
euro use the price of JAR hypo, €0.19. The app pictures show the real app with sample data.

`/info/` introduces the project through photographs, with transcription as the
focus, early partner logos and live-demo links, and links to the sector pages.
German content works without JavaScript; English, mobile navigation and the
illustrative transcription examples are added by `info/info.js`. Photo sources
and licenses are retained in the page footer.

Languages: every page is in German and English. `assets/sprache.js`, loaded
in each page's `<head>`, picks the language: `?lang=de|en` in the address,
then a choice made in the menu (`localStorage` `jar.sprache`), then the
visitor's country from Cloudflare's same-origin `/cdn-cgi/trace` (Germany,
Austria, Switzerland and Liechtenstein get German, everyone else English;
kept six hours), and offline the browser language. The switch is the
"Sprache / Language" block inside the burger menu on every page; on wide
screens the burger opens it as a small card. The main pages carry their
English as a `JAR_WOERTER_EN` block at the end of the page (German text →
English text). Whoever edits German copy updates the matching key there;
`tests/e2e/sprache.spec.mjs` loads every page with `?lang=en` and fails on any
German text without an entry (in a browser: `JAR_SPRACHE.fehlend`). Scripts
that write text themselves pass it through `JAR_SPRACHE.t()`. The legal pages,
`/mitmachen-aufnahme.html`, `/info/` and the portal keep their own
translations and take only the language from `assets/sprache.js`. The demo,
the pitch videos and decks, and the archived pages are separate per language
or unchanged.

A shared voting banner runs on the main public pages through 9 November 2026
(Europe/Berlin), linking to the BWKI audience award. `assets/vote-banner.js`
removes the notice and its layout space at midnight on 10 November, including
in tabs left open. Archived pages and the fullscreen demo clients stay separate.

The demo retries each failed or stalled map tile once. If the map remains
incomplete, it switches to the included local road network and reports the
change in the event log. Select an OpenStreetMap base layer to reconnect.

Search setup: `sitemap.xml` lists every indexable page and `tests/seo.test.mjs`
keeps it in step with the page heads: it fails when an indexable page is
missing, or when a listed URL redirects (the `/demo/<lage>/` shortcuts do, so
they stay out). Add new public pages to both. Each `<lastmod>` is the date of
the page's last commit; after committing page changes, run
`node tools/sitemap.mjs` and commit `sitemap.xml` (`--check` only reports). The
Instagram account is `@jar_medical` and the LinkedIn page is
`linkedin.com/company/jar-med`; `@jarmedical` and
`linkedin.com/company/jar-medical` belong to an unrelated company.

All information on setup, the backend and operations lives in the private
repository **`JAR-medical/website_setup`**. That covers the site overview, the
J.A.R. Corporate portal with Supabase and its security model, the transcription
server, the drone-model pipeline and the tooling notes.

This repository keeps only what the site needs to run, plus the tests that CI
runs on every push.
