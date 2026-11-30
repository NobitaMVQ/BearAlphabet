# Bear’s Alphabet

A touch game for small children: a fire engine, a burning letter, and water. German, landscape, iPad and phone.
Design rules and plans are in [CLAUDE.md](CLAUDE.md).

```bash
npm ci
npm run dev        # open the printed address; on the iPad use the Network address
npm run check      # typecheck, unit tests, production build
npm run e2e        # touch tests in a real browser (iPad and iPhone landscape)
```

Node 22+. On an iPad, open the address in Safari and use Share → Add to Home Screen for a full-screen app.

## Deploy

Static site on Cloudflare Workers (`wrangler.jsonc`): import this repository in the Cloudflare dashboard (Workers &
Pages), build command `npm run build`, deploy command `npx wrangler deploy`, then add the custom domain
`bear-alphabet.bears-studio.com` under the Worker's Domains & Routes (the Worker is named `bearalphabet`, matching `wrangler.jsonc`). Nothing else is needed: there is no backend.
