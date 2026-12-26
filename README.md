# TTV

Website concept for TTT Ventures: a mansion that builds itself as you scroll, in real-time 3D (Three.js, Vite), then a first-person film that walks in through the front door and tours every room.

- `npm install`, then `npm run dev` to edit.
- `npm run build` makes `dist/` (upload its contents to any static host) and `ttt-ventures-preview.html` (the whole site in one file; double-click to open).
- Words and photo list: `index.html` and `src/content.js`. Colours: top of `src/style.css`.
- Walkthrough: the films are `public/tour/walk-hd.mp4` (big screens), `walk.mp4` (small screens and slow connections) and `walk-tall.mp4` (phones), the visitor's scroll walks through them (`src/tour.js`; `src/reel.js` draws the frames), room names and times are in `src/tour.json`. The house in the film was modelled and rendered for this site; its source is in `film/` (`film/make.sh` lists the steps, `film/house.py` the rooms, `film/path.py` the route).
- Photo-scanned materials, skies and trees are in `public/real/`, from [Poly Haven](https://polyhaven.com) (CC0, free for commercial use, no credit required), as are the scanned pieces of furniture in the film. They load over http, so the single-file preview shows plain colours, and has the 3D walk-in instead of the film.
- Scroll timing: `BEATS` and `PATH` in `src/world.js`. House: `src/house.js`. Tower: `src/tower.js`.

Before launch: remove the `noindex` line in `index.html`, connect the quote form to a real inbox or CRM (it currently opens the visitor's email app), and get TTT's sign-off on copy and photos.
