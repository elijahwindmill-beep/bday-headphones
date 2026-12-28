# bday-headphones

One static page with a monobank Jar button and a live progress bar. No build step, no server.

- Settings: `config.js` (Jar link, long Jar id, amount buttons).
- The amount and goal come from `https://api.monobank.ua/bank/jar/<long id>`. It is not officially documented and allows about one read a minute, so the page asks every 90 seconds and keeps the last value it saw.
- Preview with made-up numbers, local only: `python3 -m http.server 8917`, then `http://localhost:8917/?demo=7450&goal=20000`.
