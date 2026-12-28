# bday-headphones

One static page with a monobank Jar button and a live progress bar. No build step, no server.

- Settings: `config.js` (Jar link, amount buttons). The goal comes from the Jar itself.
- `.github/workflows/jar.yml` reads the public amount about every 10 minutes and saves it to the `live` branch. The page shows that, and tries `api.monobank.ua` for a fresher one. Neither monobank address is officially documented.
- Preview with made-up numbers, local only: `python3 -m http.server 8917`, then `http://localhost:8917/?demo=7450&goal=20000`.
