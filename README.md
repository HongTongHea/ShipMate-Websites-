# ShipMate, Inc. — React.js + Vite Web Application

A modern, component-driven **React.js + Vite + React Router** application for [ShipMate.com](https://www.shipmate.com/) (*Dangerous Goods Training & Consulting*), featuring all 16 pages, authentic ShipMate data & imagery, the uploaded ShipMate CBT logo, persistent Light & Dark mode, hover-intent Mega-Menu, and instant `⌘K` / `Ctrl+K` Search.

## Getting Started

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Architecture

- `src/context/ThemeContext.jsx` — Persistent Light / Dark theme provider (`localStorage` + OS preference fallback).
- `src/data/shipmateData.js` — Centralized real ShipMate content (testimonials, services, industries, 16 sample forms, 20 regulatory agencies, 22 SDS languages, blog articles, search index).
- `src/components/` — Reusable UI components (`Layout`, `Header`, `Footer`, `SearchModal`, `TestimonialCarousel`, `Reveal`, `Icons`).
- `src/pages/` — All 16 full React page views mapped in `src/App.jsx`.
- `public/images/logo-shipmate.png` — ShipMate CBT brand logo.
