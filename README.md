# TTV

Website concept for TTT Ventures: a house that builds itself as you scroll, in real-time 3D (Three.js, Vite).

- `npm install`, then `npm run dev` to edit.
- `npm run build` makes `dist/` (upload its contents to any static host) and `ttt-ventures-preview.html` (the whole site in one file; double-click to open).
- Words and photo list: `index.html` and `src/content.js`. Colours: top of `src/style.css`.
- Scroll timing: `BEATS` and `PATH` in `src/world.js`. House: `src/house.js`. Tower: `src/tower.js`.

Before launch: remove the `noindex` line in `index.html`, connect the quote form to a real inbox or CRM (it currently opens the visitor's email app), and get TTT's sign-off on copy and photos.
