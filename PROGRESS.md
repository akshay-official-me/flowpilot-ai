# Template PROGRESS
Done: Next 16 static export + Tailwind 4, light/dark, SiteShell, AIModePanel (demo/BYOK, key in memory only), llm.ts (OpenAI/Anthropic/Gemini stream+complete+extractJSON), vitest, Playwright smoke, CI (+optional Cloudflare Pages deploy).
Use: `cp -r _template ../<repo>` (exclude node_modules/.git), rename in package.json, replace src/app/page.tsx, then `npm i --include=dev` (NODE_ENV=production is set in this env and skips devDeps; use `export NODE_ENV=development`).
Gates: npm run lint && npm test && npm run build && npm run e2e.
Decisions: key never stored; Anthropic via direct-browser-access header; deploy: wrangler pages deploy out --project-name <repo>.
