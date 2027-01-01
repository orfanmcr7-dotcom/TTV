# Choice Floral Design website

A static site: plain HTML pages, one stylesheet, one script. No framework, no database.

```
npm install
npm run dev      # http://localhost:5610, rebuilds when you save
npm run build    # writes the finished site to dist/
npm run check    # every link, photo, video and old address in dist/
```

Upload the contents of `dist/` to any static host (Netlify, Cloudflare Pages, or ordinary web hosting). It needs to sit at the root of its domain.

## Going live on Cloudflare Pages

1. In the Cloudflare dashboard open **Workers & Pages**, create a **Pages** project and connect this GitHub repository.
2. Use these settings:

   | Setting | Value |
   | --- | --- |
   | Production branch | the branch that holds this folder |
   | Framework preset | None |
   | Build command | `npm run build` |
   | Build output directory | `dist` |
   | Root directory (advanced) | `choice-floral` |

3. Save and deploy. The site appears at a `pages.dev` address, hidden from search engines.
4. Under **Custom domains** add `choicefloraldesign.com` and `www.choicefloraldesign.com`. Cloudflare needs the domain's nameservers pointed at it for the address without `www`.

Keep the old website's account open until the domain itself is safely held somewhere else: its DNS is run there.

## Where things are

| What | Where |
| --- | --- |
| All wording, contact details, services, legal pages, old addresses | `content/site.json` |
| Which photographs lead the home page and each gallery | `content/featured.json` |
| The galleries: every photograph and video, in order | `content/galleries/*.json` |
| Web-size photographs and videos | `public/photos/`, `public/video/` |
| Page templates | `src/pages.mjs` |
| Styles and behaviour | `src/css/style.css`, `src/js/` |

To remove a photograph from a gallery, delete its line in `content/galleries/<service>.json` and build again.

## The two forms

The inquiry form and the Subscribe field are delivered to the business email in `content/site.json` by [FormSubmit](https://formsubmit.co). The first time anyone sends the form from the live site, FormSubmit emails that inbox an **Activate Form** link. Someone with access to the inbox has to click it once. Until then, inquiries do not arrive. After that they arrive as ordinary emails.

If a send fails, the visitor sees the phone number and a link that opens the same inquiry as an email, so nothing they typed is lost.

## Old addresses

Every page of the previous site (`/stages`, `/bride-bouquets`, `/our-consultation` and so on) leads to its new home. `_redirects` covers Netlify and Cloudflare Pages with permanent redirects; small redirect pages cover everywhere else.

## Adding photographs

`scripts/encode-photos.mjs` turns a folder of originals into the three web sizes and the gallery files. Its first lines explain the layout it expects.
