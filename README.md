# Shackleton Base — Lunar Habitat Platform

An interactive 3D planning and visualisation tool for a crewed lunar surface base near the Moon's south pole (Shackleton crater region). It runs as a web app (Vite) or as a desktop app (Electron).

## What it does

The app is organised into tabs:

- **Overview** – the concept of the base and how it grows in stages.
- **Habitat** – a walkable 3D habitat built with React Three Fiber. It starts as one landed module, then grows into a hub tower with drum modules, tunnels, an outer ring, bermed pads and a surface solar farm. A first-person player can walk through the interior.
- **Engineering** – sizing and budget calculations (power, life support, radiation, mass) for the crew and modules chosen.
- **Atlas** – a textured 3D Moon globe with elevation data and points of interest.
- **Mission** – mission timeline and logistics.
- A floor-plan view and a bibliography of the sources behind the numbers.

Figures are order-of-magnitude estimates for concept exploration. They are not a flight-qualified engineering design.

## Tech stack

React 19, TypeScript, Vite, three.js, @react-three/fiber, @react-three/drei, lucide-react, Electron.

## Getting started

```bash
npm install
npm run dev        # web dev server at http://localhost:5173
npm run build      # type-check and production build into dist/
npm run preview    # serve the production build
npm run app        # build, then launch the Electron desktop app
npm run app:dev    # Electron against the live dev server
```

## Project structure

```
electron/   Electron main process
public/     Static assets (Moon colour and elevation textures)
src/
  tabs/       One component per tab
  habitat/    3D scene, modules, terrain, equipment, player controller
  moon/       Moon globe
  data/       Habitat, Moon, model and reference data
  components/ Shared components (floor plan)
  ui/         Small UI building blocks
```

## Note on images

The reference renders and CAD reference drawings used during design are not included in this repository. The Overview and Habitat tabs reference three images in `public/reference/` (`stage-1-semi-scale.jpg`, `stage-2-first-module-scalable.jpg`, `stage-3-complete.jpg`). Without them those image slots show as broken. Everything else works.
