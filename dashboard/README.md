# JAR Auris sidebar & install view (dashboard.jar-medical.tech)

This patch targets the separately hosted user dashboard at https://dashboard.jar-medical.tech/
(based on the live dashboard files as of 27 Dec 2026).

## What it adds
- A dedicated **JAR Auris** entry (`#auris`) in the logged-in left sidebar (`js/app.js`, `js/ui.js`)
- A new `js/pages/auris.js` page showing OS-aware install & download links (macOS Apple Silicon & Intel, Windows x64, Linux AppImage & `.deb`, Android guide), 3-step setup using the signed-in account & credit, shortcuts, and a direct link to https://jar-medical.tech/auris/
- A compact JAR Auris card at the top of `overview` (`js/pages/overview.js`) pointing to `#auris` and the install site
- Matching Clinical Grid styles in `css/app.css`

## Apply and preview
From the dashboard source root:

    git apply /path/to/auris-sidebar.patch

Preview locally on localhost with `?demo=1#auris` and `?demo=new#auris` in German and English.
Deploy through the existing dashboard project, retaining host files such as `_headers`.
