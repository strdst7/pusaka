# Pesona Kelantan · Pusaka

A landing page and in-browser motion-graphics film about Kelantanese cultural heritage — seven 53-second chapters (Wayang Kulit, Mak Yong, Batik Canting, Peranakan, Menora, and more) rendered live on a Canvas 2D at 1920 × 1080.

**Live:** <https://pusaka.iko.run/>

## What's inside

- **Hero landing** — title, overview and quick actions.
- **Film player** — canvas-rendered 7-chapter film with scrubber, chapter markers, play/pause, skip, mute, 0.5×–2× speed, loop, fullscreen/theatre mode and keyboard shortcuts (`Space`, `←`, `→`).
- **Scene strip** — jump straight to any chapter.
- **Audio-reactive motion** — upload any audio ≥ 55 s; onset detection re-times the cuts and drives particles, zoom and flash. Ships with a procedural guide track.
- **Cultural references** — each chapter links to its source (JKKN Pemetaan Budaya and others).
- **Export** — records the film with audio in-browser (MediaRecorder → WebM) and downloads it.

Illustrations are AI-assisted artistic interpretations, not documentary recordings.

## Run locally

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/ — single-file bundle + images
npm run preview
```

Built with React 19, Vite 7, Tailwind CSS 4, `vite-plugin-singlefile`, Cormorant Garamond and DM Sans.

## Structure

```
index.html
public/            senja.jpg, kelir.jpg, tari.jpg, batik.jpg, busana.jpg, menora.jpg, sungai.jpg, logo.svg
src/
  App.tsx          landing page + player + dialogs
  film.ts          scene data, guide music synth, audio analysis, canvas renderer
  index.css        theme + layout
  main.tsx
```
