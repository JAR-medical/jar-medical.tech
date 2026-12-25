# JAR Auris announcement

This patch targets the separately hosted user dashboard at https://dashboard.jar-medical.tech/.
The public website and Corporate portal have separate deployments.

From the dashboard source root, apply the patch with `git apply /path/to/auris.patch`.
It changes only `js/pages/overview.js`. Preview the dashboard locally with `?demo=new` and
`?demo=1` in German and English. The first card should link to the Auris download section
and the product page. Deploy through the existing dashboard project, retaining its headers
and other files.
