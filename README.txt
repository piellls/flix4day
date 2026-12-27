Flix4Day

Run node server.js with Node 20+ and visit http://localhost:8765/.
Run node test.cjs and node qa.cjs. Regenerate the sitemap with node map.cjs.

GitHub Pages serves the static catalog. Rankings and provider collections are editorial snapshots. Availability varies by region. Live TVmaze and Apple queries depend on external services. Local results remain available when requests fail.

Optional TMDB setup
Deploy worker.mjs separately with TMDB_TOKEN stored as a Cloudflare Worker secret. Configure window.FLIX_TMDB_ENDPOINT before live.js. Never commit credentials.

No full-length media is configured. Supply licensed sources and review the player flow before enabling playback. Access offers are disabled.
