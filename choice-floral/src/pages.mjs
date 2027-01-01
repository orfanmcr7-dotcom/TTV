import { mix, tally, unique } from './js/mix.js';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const P = (list = []) => list.map((t) => `<p>${esc(t)}</p>`).join('');

export function pages({ site, featured, assets }) {
  const B = site.business, S = site.services, A = site.album, all7 = [...S, A], out = {}, total = tally(unique(all7.map((s) => s.photos)).flat());
  const by = Object.fromEntries(all7.map((s) => [s.slug, s]));
  const altOf = (s, p) => p.alt || `${s.alt}, ${p.video ? 'video' : 'photograph'} ${s.photos.indexOf(p) + 1} of ${s.photos.length}`;
  const href = (R, s, p) => (p.video ? `${R}video/${s.slug}/${p.id}.mp4` : src(R, s, p, 'l'));
  const badge = (p) => (p.video ? `<span class="play">${Math.floor(p.video / 60)}:${String(p.video % 60).padStart(2, '0')}</span>` : '');
  /** Chosen photographs for a section, falling back to the start of its gallery. */
  const pick = (slug, n, key = slug) => { const s = by[slug], want = (featured[key] || []).map((id) => s.photos.find((p) => p.id === id)).filter(Boolean); return [...want, ...s.photos.filter((p) => !want.includes(p))].slice(0, n); };
  const src = (R, s, p, z) => `${R}photos/${s.slug}/${p.id}-${z}.webp`;
  const img = (R, s, p, { sizes = '100vw', eager = false, cls = '' } = {}) => {
    const set = [`${src(R, s, p, 't')} ${p.tw}w`, ...(p.mw ? [`${src(R, s, p, 'm')} ${p.mw}w`] : []), `${src(R, s, p, 'l')} ${p.w}w`].join(', ');
    return `<img${cls ? ` class="${cls}"` : ''} src="${src(R, s, p, p.mw ? 'm' : 'l')}" srcset="${set}" sizes="${sizes}" alt="${esc(altOf(s, p))}" width="${p.w}" height="${p.h}"${featured.focus?.[`${s.slug}/${p.id}`] ? ` style="object-position:${featured.focus[`${s.slug}/${p.id}`]}"` : ''}${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
  };
  const shot = (R, s, p, o = {}) => `<a class="ph ${o.a || ''}" href="${href(R, s, p)}" data-photo="${s.slug}/${p.id}" style="--t:${p.tint};--r:${(p.w / p.h).toFixed(4)}">${img(R, s, p, o)}${badge(p)}</a>`;
  const all = (R, s, label) => `<a class="link" href="${R}${s.slug}/">${label || (s.photos.length ? `See all ${tally(s.photos)}` : 'See the gallery')}</a>`;
  const tel = `tel:${B.phone.replace(/[^+\d]/g, '')}`, mail = `mailto:${B.email}`;
  const ext = (x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)}</a>`, social = B.social.map(ext).join('');
  /** A row of photographs at one height, each at its own proportions. */
  const row = (R, key, sizes) => `<div class="row">${featured[key].map((id) => A.photos.find((p) => p.id === id)).filter(Boolean).map((p) => `<div style="flex:${(p.w / p.h).toFixed(4)}">${shot(R, A, p, { sizes })}</div>`).join('')}</div>`;

  const head = (R, { title, desc, path, image, over, ld = [], noindex }) => `<!DOCTYPE html>
<html lang="en" data-root="${R}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${site.url}/${path}">`}
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(B.name)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${site.url}/${path}">${image ? `<meta property="og:image" content="${site.url}/${image}"><meta name="twitter:card" content="summary_large_image">` : ''}
<meta name="theme-color" content="#20140e">
<link rel="icon" href="${R}favicon.png" type="image/png"><link rel="apple-touch-icon" href="${R}apple-touch-icon.png">
<link rel="preload" href="${R}fonts/imbue.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${R}fonts/newsreader.woff2" as="font" type="font/woff2" crossorigin>
<script>document.documentElement.classList.add('js')</script>
<link rel="stylesheet" href="${R}${assets.css}">
${ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="head${over ? ' over' : ' plain'}"${over ? ` data-over="${over}"` : ''}>
  <a class="brand" href="${R}" aria-label="${esc(B.name)}, home">${esc(B.name)}</a>
  <nav class="head-nav" aria-label="Main"><a href="${R}#services">Services</a><a href="${R}portfolio/">Portfolio</a><a href="${R}#about">About</a><a href="${R}#consultation">Consultation</a></nav>
  <a class="head-cta" href="${R}#contact" data-focus="1">Schedule a Tour</a>
  <button class="head-menu" type="button" aria-haspopup="dialog">Menu</button>
</header>
<dialog class="menu" aria-label="Menu">
  <button class="menu-close" type="button">Close</button>
  <div class="menu-pic" aria-hidden="true"><img class="menu-logo" src="${R}logo.webp" alt="" width="344" height="338" loading="lazy"></div>
  <nav aria-label="All pages">
    <ul class="menu-big">${S.map((s) => { const p = pick(s.slug, 1)[0]; return `<li><a href="${R}${s.slug}/"${p ? ` data-pic="${src(R, s, p, p.mw ? 'm' : 'l')}"` : ''}>${esc(s.name)}</a></li>`; }).join('')}</ul>
    <ul class="menu-small"><li><a href="${R}">Home</a></li><li><a href="${R}portfolio/">Portfolio</a></li><li><a href="${R}#about">About</a></li><li><a href="${R}#consultation">Consultation</a></li><li><a href="${R}#contact">Contact</a></li></ul>
  </nav>
  <p class="menu-foot"><a href="${tel}">${esc(B.phone)}</a><a href="${mail}">${esc(B.email)}</a>${social}</p>
</dialog>
<main id="main">`;
  const foot = (R) => `</main>
<footer class="foot">
  <div class="foot-cols">
    <div><h2>Visit</h2><p><a href="${B.map}" target="_blank" rel="noopener">${esc(B.street)}<br>${esc(B.city)}, ${esc(B.state)} ${esc(B.zip)}</a></p><p>${esc(B.hours)}</p></div>
    <div><h2>Talk to us</h2><p><a href="${tel}">${esc(B.phone)}</a><br><a href="${mail}">${esc(B.email)}</a></p><p>${social}</p>
      <form class="sub" action="https://formsubmit.co/${B.email}" method="post" data-endpoint="https://formsubmit.co/ajax/${B.email}"><input type="hidden" name="_subject" value="New subscriber from the website"><input type="hidden" name="Request" value="Please add this address to the mailing list"><p class="hp" aria-hidden="true"><label>Leave this empty <input type="text" name="_honey" tabindex="-1" autocomplete="off"></label></p><label for="sub-e">Email address</label><div><input id="sub-e" name="Email" type="email" autocomplete="email" required><button type="submit">Subscribe</button></div><p class="sub-note" role="status"></p></form></div>
    <div><h2>Services</h2><ul>${S.map((s) => `<li><a href="${R}${s.slug}/">${esc(s.name)}</a></li>`).join('')}</ul></div>
    <div><h2>Explore</h2><ul><li><a href="${R}portfolio/">Portfolio</a></li><li><a href="${R}#about">About</a></li><li><a href="${R}#consultation">Consultation</a></li><li><a href="${R}#contact">Contact</a></li></ul></div>
  </div>
  <img class="foot-logo" src="${R}logo.webp" alt="Choice Floral Design logo" width="344" height="338" loading="lazy">
  <p class="foot-mark" aria-hidden="true"><span class="fit">${esc(B.name)}</span></p>
  <div class="foot-base"><p>${esc(site.footer.copyright)}</p><p><a href="${R}terms/">${esc(site.footer.terms)}</a><a href="${R}privacy/">${esc(site.footer.privacy)}</a></p></div>
</footer>
<script type="application/json" id="cats">${JSON.stringify(all7.map((s) => ({ slug: s.slug, name: s.name, n: s.photos.length })))}</script>
<script defer src="${R}${assets.js}"></script>
</body>
</html>`;

  /* ---------------------------------------------------------------- pieces */
  const form = (R) => `<form class="enquiry" action="https://formsubmit.co/${B.email}" method="post" data-endpoint="https://formsubmit.co/ajax/${B.email}" data-to="${B.email}" data-tel="${esc(B.phone)}">
  <div><h3>${esc(site.contact.formTitle)}</h3><p>Name and email are required.</p></div>
  <input type="hidden" name="_template" value="table"><input type="hidden" name="_subject" value="Consultation inquiry from the website"><p class="hp" aria-hidden="true"><label>Leave this empty <input type="text" name="_honey" tabindex="-1" autocomplete="off"></label></p>
  <div class="f"><label for="f-name">Name</label><input id="f-name" name="Name" type="text" autocomplete="name" required data-need="Enter your name." aria-describedby="f-name-e"><p class="e" id="f-name-e"></p></div>
  <div class="f half"><label for="f-phone">Phone</label><input id="f-phone" name="Phone" type="tel" autocomplete="tel" pattern="[0-9+\\-\\s\\(\\).]{7,}" data-bad="Enter a phone number with at least 7 digits." aria-describedby="f-phone-e"><p class="e" id="f-phone-e"></p></div>
  <div class="f half"><label for="f-email">Email</label><input id="f-email" name="Email" type="email" autocomplete="email" required data-need="Enter your email address." data-bad="Enter a full email address, like name@example.com." aria-describedby="f-email-e"><p class="e" id="f-email-e"></p></div>
  <div class="f half"><label for="f-date">Event date</label><input id="f-date" name="Event date" type="date" aria-describedby="f-date-e"><p class="e" id="f-date-e"></p></div>
  <div class="f half"><label for="f-type">Event type</label><select id="f-type" name="Event type"><option value="">Choose one</option>${site.contact.eventTypes.map((t) => `<option>${esc(t)}</option>`).join('')}</select></div>
  <div class="f"><label for="f-venue">Venue</label><input id="f-venue" name="Venue" type="text" autocomplete="off"></div>
  <fieldset class="f"><legend>Design requirements</legend><div class="ticks">${S.map((s) => `<label><input type="checkbox" name="Design requirements" value="${esc(s.name)}"><span>${esc(s.name)}</span></label>`).join('')}</div></fieldset>
  <div class="f"><label for="f-msg">Message</label><textarea id="f-msg" name="Message" rows="4" aria-describedby="f-msg-e"></textarea><p class="e" id="f-msg-e"></p></div>
  <button class="btn dark" type="submit">Send inquiry</button>
  <p class="form-note" role="status" tabindex="-1"></p>
</form>`;
  const contact = (R) => `<section class="contact" id="contact" aria-labelledby="contact-h">
  <div class="contact-in">
    <div class="contact-say"><h2 id="contact-h" data-in>${esc(site.contact.heading)}</h2>${site.contact.intro?.length ? `<div class="lede" data-in>${P(site.contact.intro)}</div>` : ''}
      <address data-in><strong>${esc(B.name)}</strong>
        <a href="${B.map}" target="_blank" rel="noopener">${esc(B.street)}<br>${esc(B.city)}, ${esc(B.state)} ${esc(B.zip)}</a>
        <span><a href="${tel}">${esc(B.phone)}</a><a href="${mail}">${esc(B.email)}</a></span>
        <span>${esc(B.hours)}</span></address>
      <p class="contact-acts" data-in><a class="btn light" href="${tel}">Call us</a><a class="btn ghost" href="${mail}">Email us</a></p>
      <p class="contact-go" data-in>Directions with ${B.directions.map(ext).join(', ').replace(/, ([^,]*)$/, ' or $1')}</p></div>
    ${form(R)}
  </div>
</section>`;
  const chips = `<div class="chips" role="group" aria-label="Filter the portfolio by service"><button class="chip" type="button" data-slug="all" aria-pressed="true">Everything</button>${all7.map((s) => `<button class="chip" type="button" data-slug="${s.slug}" aria-pressed="false">${esc(s.name)} <small>${s.photos.length}</small></button>`).join('')}</div>`;
  const title = (s, R, more = '') => `<div class="s-head" data-in><h2 id="h-${s.slug}">${esc(s.name)}</h2>${P(s.text)}${more}${all(R, s)}</div>`;

  const mason = (s, p, k, R1 = '../', lazy = k > 3) => { const span = Math.round((50 * p.h) / p.w) + 2; return `<a class="ph" style="--s:${span};--t:${p.tint}" href="${href(R1, s, p)}" data-photo="${s.slug}/${p.id}"><img src="${src(R1, s, p, 't')}" alt="${esc(altOf(s, p))}" width="${p.w}" height="${p.h}"${lazy ? ' loading="lazy"' : ''} decoding="async">${badge(p)}</a>`; };
  const mixed = mix(unique(all7.map((x) => x.photos.map((p) => ({ x, p, id: p.id })))));
  const first = (R, n) => mixed.slice(0, n).map(({ x, p }, k) => mason(x, p, k, R, true)).join('');

  /* ---------------------------------------------------------------- home */
  const R0 = './', stage = by['wedding-stages'], hero = featured.hero.map((h) => ({ s: stage, p: stage.photos.find((x) => x.id === h.wide), tall: stage.photos.find((x) => x.id === h.tall) })).filter((x) => x.p && x.tall);
  const setOf = (s, p) => `${p.mw ? `${src(R0, s, p, 'm')} ${p.mw}w, ` : ''}${src(R0, s, p, 'l')} ${p.w}w`;
  const heroShot = ({ s, p, tall }, i) => { const d = i ? 'data-' : ''; return `<picture class="hero-shot${i ? '' : ' on'}"><source media="(max-aspect-ratio: 1/1)" ${d}srcset="${setOf(s, tall)}" sizes="${Math.round((tall.w / tall.h) * 100)}svh"><img ${d}src="${src(R0, s, p, 'l')}" ${d}srcset="${setOf(s, p)}" sizes="max(100vw, ${Math.round((p.w / p.h) * 100)}svh)" alt="${esc(altOf(s, p))}" width="${p.w}" height="${p.h}"${i ? '' : ' fetchpriority="high"'} decoding="async"></picture>`; };
  const st = by['wedding-stages'], dr = by['pipe-and-drape'], ce = by['ceiling-draping'], th = by['throne-chairs'], bq = by['bridal-bouquets'], cp = by['centerpieces'], fw = by['flower-walls'];
  const biz = { '@context': 'https://schema.org', '@type': ['Florist', 'LocalBusiness'], '@id': `${site.url}/#business`, name: B.name, url: `${site.url}/`, telephone: B.phone, email: B.email, foundingDate: '2020', logo: `${site.url}/apple-touch-icon.png`, hasMap: B.map, geo: { '@type': 'GeoCoordinates', latitude: B.lat, longitude: B.lng }, address: { '@type': 'PostalAddress', streetAddress: B.street, addressLocality: B.city, addressRegion: B.state, postalCode: B.zip, addressCountry: 'US' }, areaServed: ['Washington, DC', 'Maryland', 'Virginia'], image: hero[0] ? `${site.url}/photos/${hero[0].s.slug}/${hero[0].p.id}-l.webp` : undefined, hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Services', itemListElement: S.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.name, url: `${site.url}/${s.slug}/` } })) }, ...(B.social?.length ? { sameAs: B.social.map((x) => x.url) } : {}) };
  const colsOf = (list, n) => Array.from({ length: n }, (_, i) => list.filter((_, k) => k % n === i));

  out['index.html'] = head(R0, { title: site.seo.homeTitle, desc: site.seo.homeDesc, path: '', image: hero[0] && `photos/${hero[0].s.slug}/${hero[0].p.id}-l.webp`, over: '1.1', ld: [biz] }) + `
<section class="hero" aria-label="Welcome">
  <div class="hero-pin">
    <div class="hero-shots">${hero.map(heroShot).join('')}</div>
    <canvas aria-hidden="true"></canvas>
    <div class="hero-copy">
      <h1><span>${esc(site.hero.line1)}</span> <span>${esc(site.hero.line2)}</span></h1>
      <div class="hero-row"><p>${esc(site.hero.sub)}</p><div class="acts"><a class="btn light" href="#services">Explore our work</a><a class="btn ghost" href="#contact" data-focus="1">Schedule a tour</a></div></div>
    </div>
  </div>
</section>

<section class="bloom" id="about" aria-label="About ${esc(B.name)}">
  <div class="bloom-pin"><canvas aria-hidden="true"></canvas>
    <div class="bloom-copy">${site.about.steps.map((x, i) => `<div class="bloom-step${i ? '' : ' on'}">${i ? '' : `<h2>${esc(x.heading)}</h2>`}${i ? `<h3>${esc(x.heading)}</h3>` : ''}${P(x.text)}</div>`).join('')}</div>
  </div>
</section>
<div class="about-row" data-in>${row(R0, 'about', '(max-width:700px) 60vw, 38vw')}</div>

<div id="services">
<section class="s-reel" aria-labelledby="h-${st.slug}"><div class="reel-pin">
  <div class="reel-track"><div class="reel-intro">${title(st, R0)}</div>${pick(st.slug, 12).map((p) => `<div class="reel-card" style="--r:${(p.w / p.h).toFixed(4)}">${shot(R0, st, p, { sizes: '(max-width:860px) 80vw, 60vw' })}</div>`).join('')}<div class="reel-end">${all(R0, st)}</div></div>
</div></section>

<section class="s-drape" aria-labelledby="h-${dr.slug}">
  ${title(dr, R0)}
  <div class="drape-row">${pick(dr.slug, 5).map((p) => `<div class="veil">${shot(R0, dr, p, { sizes: '(max-width:860px) 60vw, 34vw' })}<i aria-hidden="true"></i><i aria-hidden="true"></i></div>`).join('')}</div>
</section>

<section class="s-sky" aria-labelledby="h-${ce.slug}">
  <div class="sky-stage"><div class="sky-plane">${pick(ce.slug, 4).map((p) => shot(R0, ce, p, { sizes: '(max-width:860px) 70vw, 40vw' })).join('')}</div></div>
  ${title(ce, R0)}
</section>

<section class="s-throne" aria-labelledby="h-${th.slug}">
  ${title(th, R0)}
  <div class="throne-row">${pick(th.slug, 5).map((p, i) => `<div data-in style="--i:${Math.abs(i - 2)}">${shot(R0, th, p, { sizes: i === 2 ? '(max-width:860px) 90vw, 36vw' : '(max-width:860px) 45vw, 18vw' })}</div>`).join('')}</div>
</section>

<section class="s-ring" aria-labelledby="h-${bq.slug}">
  ${title(bq, R0)}
  <div class="ring" aria-label="Bridal bouquets, drag to turn"><div class="ring-wheel">${pick(bq.slug, 14).map((p) => `<div class="ring-item">${shot(R0, bq, p, { sizes: '(max-width:860px) 62vw, 24vw' })}</div>`).join('')}</div></div>
</section>

<section class="s-cols" aria-labelledby="h-${cp.slug}">
  <div class="cols">${colsOf(pick(cp.slug, 20), 4).map((c) => `<div class="col">${c.map((p) => shot(R0, cp, p, { sizes: '(max-width:860px) 46vw, 20vw' })).join('')}</div>`).join('')}</div>
  ${title(cp, R0)}
</section>

<section class="s-wall" aria-labelledby="h-${fw.slug}">
  ${title(fw, R0)}
  <div class="wall" data-n="${Math.min(8, fw.photos.length)}">${pick(fw.slug, 8).map((p) => `<div class="tile">${shot(R0, fw, p, { sizes: '(max-width:860px) 50vw, 30vw' })}</div>`).join('')}</div>
</section>
</div>

<section class="portfolio" id="portfolio" aria-labelledby="pf-h" data-full="0">
  <div class="pf-head" data-in><h2 id="pf-h">${esc(site.portfolio.heading)}</h2><p class="pf-count" aria-live="polite">${total}</p></div>
  ${chips}
  <div class="masonry-wrap"><div class="masonry" data-set>${first(R0, 24)}</div></div><div class="more" hidden></div>
  <p class="pf-go"><a class="btn dark pf-all" href="./portfolio/">Open the full portfolio</a></p>
</section>

<section class="consult" id="consultation" aria-labelledby="co-h">
  <div class="consult-say"><h2 id="co-h">${esc(site.consultation.heading)}</h2><a class="btn dark" href="#contact" data-focus="1">Schedule a tour</a></div>
  <ol class="suite">${site.consultation.steps.map((x, i) => `<li class="card" style="--k:${i}"><div class="card-in"><img class="seal" src="${R0}logo.webp" alt="" width="344" height="338" loading="lazy"><h3>${esc(x.title)}</h3><p class="when">${esc(x.when)}</p><div class="card-say">${P(x.text)}</div>${row(R0, x.photos, '(max-width:860px) 40vw, 20vw')}</div></li>`).join('')}</ol>
</section>
${contact(R0)}
` + foot(R0);

  /* ---------------------------------------------------------------- one page per service, every photograph on it */
  const R1 = '../';
  S.forEach((s, i) => {
    const cover = pick(s.slug, 1, `${s.slug}:cover`)[0] || pick(s.slug, 1)[0], next = S[(i + 1) % S.length], prev = S[(i + S.length - 1) % S.length];
    const thumb = (x) => { const p = pick(x.slug, 1)[0]; return p ? img(R1, x, p, { sizes: '50vw' }) : ''; };
    out[`${s.slug}/index.html`] = head(R1, { title: `${s.name} | ${B.name}, Centreville, VA`, desc: s.desc, path: `${s.slug}/`, image: cover && `photos/${s.slug}/${cover.id}-l.webp`, over: '.55', ld: [{ '@context': 'https://schema.org', '@type': 'ImageGallery', name: s.name, url: `${site.url}/${s.slug}/`, about: { '@type': 'Service', name: s.name, provider: { '@id': `${site.url}/#business` } }, image: s.photos.filter((p) => !p.video).slice(0, 30).map((p) => `${site.url}/photos/${s.slug}/${p.id}-l.webp`) }, { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: `${site.url}/` }, { '@type': 'ListItem', position: 2, name: s.name, item: `${site.url}/${s.slug}/` }] }] }) + `
<section class="cover">${cover ? img(R1, s, cover, { eager: true, cls: 'cover-img' }) : ''}<div class="cover-copy"><h1>${esc(s.name)}</h1><p>${tally(s.photos)}</p></div></section>
<section class="gallery" aria-label="${esc(s.name)} gallery">${s.text?.length ? `<div class="gallery-say">${P(s.text)}</div>` : ''}
  <nav class="chips" aria-label="Other galleries">${S.map((x) => `<a class="chip" href="${R1}${x.slug}/"${x === s ? ' aria-current="page"' : ''}>${esc(x.name)} <small>${x.photos.length}</small></a>`).join('')}</nav>
  <div class="masonry-wrap"><div class="masonry">${s.photos.map((p, k) => mason(s, p, k)).join('')}</div></div>
</section>
<section class="invite"><h2>${esc(site.consultation.steps[0].title)}</h2>${P(site.invite)}<a class="btn dark" href="${R1}#contact">Schedule a tour</a></section>
<nav class="nextprev" aria-label="More services"><a href="${R1}${prev.slug}/">${thumb(prev)}<span>${esc(prev.name)}</span></a><a href="${R1}${next.slug}/">${thumb(next)}<span>${esc(next.name)}</span></a></nav>
` + foot(R1);
  });

  out['portfolio/index.html'] = head(R1, { title: `Portfolio | ${B.name}`, desc: site.seo.portfolioDesc, path: 'portfolio/', image: hero[0] && `photos/${hero[0].s.slug}/${hero[0].p.id}-l.webp` }) + `
<section class="portfolio full" aria-labelledby="pf-h" data-full="1">
  <div class="pf-head"><h1 id="pf-h">Portfolio</h1><p class="pf-count" aria-live="polite">${total}</p></div>
  ${chips}
  <div class="masonry-wrap"><div class="masonry" data-set>${first(R1, 48)}</div></div><div class="more" hidden><button class="btn dark" type="button">Show more</button></div>
  <noscript><ul class="plain-list">${S.map((s) => `<li><a href="${R1}${s.slug}/">${esc(s.name)}, ${tally(s.photos)}</a></li>`).join('')}</ul></noscript>
</section>` + foot(R1);

  /* ---------------------------------------------------------------- terms, privacy, not found, old addresses */
  for (const k of ['terms', 'privacy']) { const d = site.legal[k]; out[`${k}/index.html`] = head(R1, { title: `${d.title} | ${B.name}`, desc: `${d.title} for ${B.name}.`, path: `${k}/` }) + `<article class="legal"><h1>${esc(d.title)}</h1>${d.body.map((b) => (b.h ? `<h2>${esc(b.h)}</h2>` : b.li ? `<ul>${b.li.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : `<p>${esc(b.p ?? b)}</p>`)).join('')}</article>` + foot(R1); }
  out['404.html'] = head(site.base || '/', { title: `Page not found | ${B.name}`, desc: 'This page does not exist.', path: '404.html', noindex: true }) + `<article class="legal"><h1>This page has moved on.</h1><p>The address you followed isn’t here. The galleries and contact details are.</p><p><a class="btn dark" href="${site.base || '/'}portfolio/">See the portfolio</a></p></article>
<script>(function(m,b){var s=location.pathname.slice(b.length).split('/')[0];if(m[s]!==undefined)location.replace(b+m[s])})(${JSON.stringify({ ...site.redirects, ...Object.fromEntries(S.map((s) => [s.slug, `${s.slug}/`])) })},${JSON.stringify(site.base || '/')})</script>` + foot(site.base || '/');
  for (const [old, to] of Object.entries(site.redirects)) { const up = '../'.repeat(old.split('/').length); out[`${old}/index.html`] = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(B.name)}</title><link rel="canonical" href="${site.url}/${to.replace(/#.*/, '')}"><meta http-equiv="refresh" content="0; url=${up}${to}"></head><body><p><a href="${up}${to}">Continue to ${esc(B.name)}</a></p></body></html>`; }
  const real = Object.keys(out).filter((f) => f.endsWith('index.html') && !Object.keys(site.redirects).some((o) => f === `${o}/index.html`)).map((f) => f.replace('index.html', ''));
  out['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${real.map((f) => { const s = by[f.replace(/\/$/, '')]; return `<url><loc>${site.url}/${f}</loc>${s ? s.photos.map((p) => `<image:image><image:loc>${site.url}/photos/${s.slug}/${p.id}-l.webp</image:loc></image:image>`).join('') : ''}</url>`; }).join('')}</urlset>\n`;
  out['robots.txt'] = `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`;
  out['_redirects'] = [...Object.entries(site.redirects).map(([o, t]) => `/${o} /${t} 301`), ...Object.entries(site.redirects).map(([o, t]) => `/${o}/* /${t} 301`), '/centerpieces/item-id-* /centerpieces/ 301'].join('\n') + '\n';
  // Netlify and Cloudflare Pages read this file. Preview addresses stay out of search results; the real domain does not.
  const keep = (path, age) => `${path}\n  Cache-Control: public, max-age=${age}`;
  out['_headers'] = ['/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin', keep('/photos/*', 2592000), keep('/video/*', 2592000), keep('/fonts/*', 31536000), keep('/assets/*', 31536000), 'https://:project.pages.dev/*\n  X-Robots-Tag: noindex', 'https://:version.:project.pages.dev/*\n  X-Robots-Tag: noindex'].join('\n\n') + '\n';
  return out;
}
