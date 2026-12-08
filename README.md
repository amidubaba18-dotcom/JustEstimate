# EstimatePro

A local-only estimate builder for contractors built with **Expo (SDK 56)**, **React Native** and **expo-router**. Designed for plumbers and handymen in Ghana, with GHS pricing and a pre-loaded plumbing catalog.

## Features

- **Catalog** — 76 pre-loaded plumbing products across 7 categories (pipes, fittings, faucets, tanks, tools, cement/chemicals, accessories). Add, edit, delete products with photos, categories and units.
- **Estimate builder** — pick items from the catalog, add custom items, edit quantities and line totals directly, add labor lines with editable descriptions, and optionally apply VAT.
- **Voice input** — say things like "four pvc elbows" or "labor fifty" to add items and labor hands-free (Android / iOS).
- **History** — every saved estimate is searchable, viewable, editable, and duplicable.
- **Exports** — share any estimate as a PDF, image, or text summary (WhatsApp-friendly).
- **Business profile** — store your business name, contact and a default VAT rate.

## No backend

Everything is stored locally on the device with AsyncStorage. No accounts, no cloud, no data leaves your phone.

## Data & defaults

On first launch the app seeds a default plumbing catalog, so new installs have products ready to use. In **Settings** you can:

- See how many products and estimates are stored.
- Restore the default catalog (removes custom products and edits).
- Delete all saved estimates.

## Get started

```bash
npm install
npx expo start
```

Scan the QR code with the Expo Go app or press `a` for Android / `i` for iOS.

### Development build

Voice input and image export rely on native modules, so use a development build:

```bash
npx expo run:android
npx expo run:ios
```

### Type checking

```bash
npx tsc --noEmit
```

## Project structure

```
src/
  app/            expo-router screens (catalog, estimate, history, settings)
  components/     shared UI (screen header, estimate image export)
  constants/      default plumbing catalog
  services/       AsyncStorage access (estimates, products, profile)
  stores/         zustand state (estimate builder, app)
  utils/          numbers, PDF/text export, voice parser, speech helpers
```