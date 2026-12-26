# Multilingual urology practice website

A German, English and Persian practice website with a scroll-driven anatomy explorer. The public interface lets visitors find opening hours, explore services and read patient information. A separate appointment prototype demonstrates how patients and staff can manage bookings.

## Run locally

Use Node.js 24 LTS and npm. Run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open [the local website](http://127.0.0.1:4211/). Switch to Persian to check the right-to-left layout. Scroll through the anatomy section, then enable reduced motion in the operating system and compare the experience. Open the map settings to inspect the consent flow.

```sh
npm test
npm run build
npm run preview
```

The test starts a temporary loopback HTTP server and a disposable SQLite database. The production build generates the localized content, type-checks the site and bundles the frontend into `dist/`.

## Code tour

| Area | Design choice | Entry point |
| --- | --- | --- |
| Multilingual pages | Generate the home page, legal notice and privacy page from language-specific content. | [Content pipeline](scripts/prepare-content.mjs) |
| Anatomy explorer | Map scroll position to a camera and composite organ textures with WebGL. | [Renderer](src/lib/anatomy-renderer.ts) · [Camera](src/lib/anatomy-camera.ts) |
| Privacy controls | Load the external map after consent and allow visitors to change their preference. | [Consent logic](public/legacy/consent.js) |
| Appointment booking | Test overlapping requests for the same half-hour slot, patient isolation, cancellation and logout. | [Integration test](portal/scripts/test-appointments.mjs) · [Node.js prototype](portal/server/appointments.mjs) |
| Staff workspace | Review the React conversation UI, PHP endpoints, MariaDB schema and notification retries. | [Portal UI](portal/src/components/AppointmentCases.tsx) · [PHP and SQL](portal/server/plesk/) |

## Scope

This portfolio edition uses sample practice details and SVG placeholders for the clinic photographs and logo. The medical and legal copy illustrates page layout. Use synthetic data for demonstrations.

The website runs independently. The portal directory contains development source for a separate service. Its Node.js test exercises the SQLite implementation. The PHP implementation requires a separately configured host, database, private settings and mail worker. Keep the portal outside the public website's document root.

Font licenses are available in [assets/fonts](public/assets/fonts/). See [third-party notices](public/licenses/) for component credits.
