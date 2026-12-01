# MyPlane

Responsive personal planning and reminder frontend built with Next.js 16, React 19, and Tailwind CSS.

## Setup

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Environment

Set `NEXT_PUBLIC_API_BASE_URL` to the documented backend URL. Authentication should use secure cookies. Never expose access tokens or private API responses to client storage or a shared service-worker cache.

## Validation

```bash
npm run lint
npm run build
```

## PWA

The app provides `public/sw.js` and an app manifest. The service worker installs automatically from the browser entry page. Push permission and backend subscriptions must be integrated through a documented API contract.
