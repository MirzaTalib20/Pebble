# ClipStack Marketing Website

Single-page static marketing site for **ClipStack**, built with **Next.js (App Router)**, **Tailwind CSS**, and **Framer Motion**.

## Highlights

- **Dark theme** (`#0b0b0f`) with electric blue (`#3b82f6`) accents, `Inter` & `JetBrains Mono` via `next/font/google`, subtle 1px borders, and soft radial glows.
- **100% code-built visuals**: interactive animated Hero panel mockup, code syntax theme switcher, color format converter demo, file-group card, live fuzzy search demo, link-cleaning toggle, Alt-hover preview demo, keyboard keycap grid, and custom SVG privacy shield.
- **Accessible & reduced-motion aware**: semantic HTML, skip-to-content link, visible focus rings, ARIA accordion/tabs, and global `<MotionConfig reducedMotion="user">`.
- **Static export ready** (`output: 'export'` in `next.config.ts`) for instant deployment to Vercel or Netlify.

## Project Structure

```text
website/
├── src/
│   ├── app/
│   │   ├── layout.tsx        # SEO metadata, Open Graph, Google Fonts, MotionProvider
│   │   ├── page.tsx          # Single-page composition
│   │   ├── globals.css       # Tailwind base, focus styles, keycap utility
│   │   └── icon.svg          # SVG favicon
│   ├── components/
│   │   ├── Navbar.tsx
│   │   ├── Hero.tsx
│   │   ├── ColumnsStrip.tsx
│   │   ├── Features.tsx
│   │   ├── Privacy.tsx
│   │   ├── Pricing.tsx
│   │   ├── Faq.tsx
│   │   ├── FinalCta.tsx
│   │   ├── Footer.tsx
│   │   ├── MotionProvider.tsx
│   │   └── Reveal.tsx
│   └── data/
│       ├── site.ts           # Download URL, columns, privacy points
│       ├── features.ts       # Alternating feature copy
│       ├── pricing.ts        # Free & Premium tier cards
│       └── faq.ts            # FAQ accordion items
├── next.config.ts
└── tailwind.config.ts
```

## Updating the Download Link

Change `DOWNLOAD_URL` in `src/data/site.ts` (defaults to `/download/ClipStack-Setup.exe`). If hosting the installer directly from `public/download/ClipStack-Setup.exe`, place your built `.exe` there.

## Local Development

```bash
cd website
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Typecheck & Static Build

```bash
npm run typecheck
npm run build
```

This outputs the static site to `website/out/`.

## Deploy

### Vercel
1. Import the repository in Vercel.
2. Set **Root Directory** to `website`.
3. Leave Build Command as `npm run build` and Output Directory as `out`.

### Netlify
1. Connect the repository in Netlify.
2. Set **Base directory** to `website`, **Build command** to `npm run build`, and **Publish directory** to `website/out`.
