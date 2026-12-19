# PIXELREPLAY — 16x16 Pixel Art Studio with Time-Lapse Replay

Pure Vanilla HTML5, CSS3, and ES6+ JavaScript DOM-grid pixel art studio built for **Script Wars (20 Dec 2026)** — **Task 02 (Easy, 100 pts)**.

![PixelReplay Studio](screenshot.png)

## Live Demo & Repository

- **Repository:** https://github.com/ayush-mg/pixel-replay
- **Live Demo (Vercel):** _TBD after Vercel deployment_

## Features

- **16x16 Pure DOM Grid:** Built with CSS Grid (`grid-template-columns: repeat(16, 1fr)`) and single-container event delegation (`pointerdown`, `pointermove` on `#pixelgrid`, `pointerup`/`pointercancel` on `window`).
- **Tools & Palette:** Brush (`B`), Paint Bucket flood fill (`G`), Eraser (`E`), 12 preset swatches, and custom `<input type="color">` picker.
- **Branching Undo / Redo Stack:** Full Undo (`Ctrl+Z`) and Redo (`Ctrl+Y` / `Ctrl+Shift+Z`) that groups continuous drag strokes and flood fills, and clears `redostack` on any new edit after undoing.
- **Time-Lapse Replay Mode:** Replays every recorded paint action chronologically from a blank grid at `1x`, `2x`, or `4x` speed while locking user edits during playback.
- **Persistence & Export:** Auto-saves `board`, `undostack`, `redostack`, and `replaylog` to `localStorage` (`pixelreplaystate`), includes `Clear Board`, and supports **Export PNG** (`512x512`).
- **Interactive Visual Craft:** Cursor swatch trail, pixel burst shards on paint/fill, and a toggleable **3D Stage** (`perspective(1050px) rotateX(22deg) rotateZ(-8deg)`).

---

## Data Structures

- `board`: `Array(256)` storing hex color strings (or `""` for blank cells).
- `undostack` / `redostack`: Arrays of grouped action objects `{ type: "stroke" | "fill" | "clear", changes: [{ idx, prev, next }, ...] }`.
- `replaylog`: Separate chronological array of `{ idx, color }` (or `{ clear: true }`) entries used exclusively for Time-Lapse Replay.

---

## README Questions

### Question 01
> *When I drag across 5 cells in one go, what exact data are you pushing to `undoStack`? And if my mouse moves over the same cell twice during that drag, how do you make sure you don't overwrite its original color?*

In `paintcell(idx, color)` (`script.js` lines 139–149) and `finishstroke()` (`script.js` lines 160–171):

1. When you drag across 5 cells in one go, `strokemap` (`Map`) collects one entry per unique cell index. On `pointerup`, `finishstroke()` filters out no-op edits (`ch.prev !== ch.next`) and pushes a **single grouped stroke object** to `undostack` via `recordaction`:
   ```js
   {
     type: "stroke",
     changes: [
       { idx: 18, prev: "", next: "#2563eb" },
       { idx: 19, prev: "", next: "#2563eb" },
       { idx: 20, prev: "", next: "#2563eb" },
       { idx: 21, prev: "", next: "#2563eb" },
       { idx: 22, prev: "", next: "#2563eb" }
     ]
   }
   ```
2. If your pointer moves over the **same cell twice** during that drag, `strokemap.has(idx)` is already `true` in `paintcell`:
   ```js
   if (!strokemap.has(idx)) {
     if (board[idx] === color) return;
     strokemap.set(idx, { idx, prev: board[idx], next: color });
   } else {
     strokemap.get(idx).next = color;
   }
   ```
   Because `prev` is only recorded the first time `idx` is touched in that drag, subsequent passes over the same cell preserve its original `prev` color.

### Question 02
> *For the replay feature, are you reading from `undoStack` or a separate log? Show me what happens in your code if I change the speed or hit Clear Board while a replay is running.*

Replay reads from a **separate chronological `replaylog`** array (populated in `recordaction`, `script.js` lines 150–159), rather than `undostack`, so undoing/redoing or clearing the board never corrupts the time-lapse timeline.

- **Changing speed (`1x`, `2x`, `4x`) mid-replay:** `stepreplay()` (`script.js` lines 240–259) computes the timeout delay dynamically on every frame using `Math.max(12, Math.round(64 / replayspeed))`. Clicking a speed button updates `replayspeed` immediately, so the next scheduled frame adopts the new speed without restarting playback.
- **Hitting `Clear Board` mid-replay:** `clearboard()` (`script.js` lines 275–294) calls `stopreplay()` first, which runs `clearTimeout(replaytimer)`, sets `isreplaying = false`, removes `.locked` from `#pixelgrid`, hides `#replaybar`, and then clears all 256 cells and saves cleanly to `localStorage`.

---

## Run Locally

Open `index.html` directly in a browser, or serve the folder statically:

```bash
python -m http.server 4174
```
