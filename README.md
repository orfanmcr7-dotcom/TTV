# TTV

Website concept for TTT Ventures: a mansion that builds itself as you scroll, then lifts off so visitors can furnish nine rooms, in real-time 3D (Three.js, Vite).

- `npm install`, then `npm run dev` to edit.
- `npm run build` makes `dist/` (upload its contents to any static host) and `ttt-ventures-preview.html` (the whole site in one file; double-click to open).
- Words and photo list: `index.html` and `src/content.js`. Colours: top of `src/style.css`.
- Room designer: rooms and starting furniture in `src/rooms.js`, the catalogue in `src/furniture.js`, walls and lighting in `src/plan.js`, tools and panel in `src/studio.js`. A visitor's design is kept in their own browser and added to the quote email.
- Photo-scanned materials, skies, trees and furniture are in `public/real/`, from [Poly Haven](https://polyhaven.com) (CC0, free for commercial use, no credit required). They load over http, so the single-file preview shows plain colours and simpler furniture instead.
- Scroll timing: `BEATS` and `PATH` in `src/world.js`. House: `src/house.js`. Tower: `src/tower.js`.

Before launch: remove the `noindex` line in `index.html`, connect the quote form to a real inbox or CRM (it currently opens the visitor's email app), and get TTT's sign-off on copy and photos.
