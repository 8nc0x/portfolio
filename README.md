# snc0x portfolio

One page, no build step: `index.html`, `style.css`, `main.js`, two self-hosted fonts (OFL, see `fonts/LICENSES.txt`).

Run it: `node serve.mjs`, then open http://localhost:4400. To publish, upload everything except `serve.mjs` and this file to any static host.

- Each project is a `<section class="room">` with its own wall (`--wall`) and oil-paint (`--oil`) colour.
- The cord is measured from the page in `layCord()`, so text can change length without breaking it.
- The demos are toys with sample data. Nothing is sent anywhere.
- Facts to keep fresh: commit count (PayXmint), stars (Coursera), size and speed (Wisp).
- Meow API and PrintFast point at temporary `trycloudflare.com` addresses. They change if their tunnels restart: update the two `.go` links in `index.html`.
