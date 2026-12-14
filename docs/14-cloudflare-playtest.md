# Cloudflare playtest

This repo ships an optional Wrangler config for a standalone `ouroboros-playtest` Worker. It serves only Vite's `dist/` static assets. It does not configure production routes, KV, databases, telemetry, or automatic deployment on push.

Run from the repository on a machine where Wrangler can reach and authenticate with Cloudflare:

```sh
npm ci
npm run build
npx wrangler@4.173.1 login
npx wrangler@4.173.1 whoami
npx wrangler@4.173.1 deploy --config wrangler.preview.jsonc --dry-run
```

Before deploying, verify the active account and that `ouroboros-playtest` is unused. If that name is occupied, choose another name in the config rather than replacing a Worker with unknown purpose. When ready, remove `--dry-run` from the last command. Cloudflare prints the public `workers.dev` URL. If you only want local play, run `npm run dev` instead; no Cloudflare login is needed.

The package dry run passed. No live Worker was deployed during that verification.
