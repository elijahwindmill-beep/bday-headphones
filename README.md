# bday-headphones

One static page with a monobank Jar button and a live progress bar. No build step, no server.

- Settings: `config.js` (Jar link, amount buttons). The goal comes from the Jar itself.
- `.github/workflows/jar.yml` reads the public amount about every 10 minutes and saves it to the `live` branch. The page shows that, and tries `api.monobank.ua` for a fresher one. Neither monobank address is officially documented.
- Preview with made-up numbers, local only: `python3 -m http.server 8917`, then `http://localhost:8917/?demo=7450&goal=20000`.
- 3D model: `headphones.glb` (web copy of the GUD Carrier headphones). `src/scene.js` is bundled into `scene.js`: `npm i three esbuild && npx esbuild src/scene.js --bundle --minify --format=esm --outfile=scene.js`.
