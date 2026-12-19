# PIXELREPLAY — 16x16 Sketchbook Pixel Studio

Pure Vanilla HTML5, CSS3, and ES6+ JavaScript DOM-grid pixel art studio built for **Script Wars (20 Dec 2026)** — **Task 02 (Easy, 100 pts)**.

## Live Demo & Repository

- **Repository:** https://github.com/ayush-mg/pixel-replay
- **Live Demo (Vercel):** https://pixel-replay-theta.vercel.app/

## Screenshots

### 1. Open-Sketchbook Studio & Mirror X Symmetry

![PixelReplay Mirror X Sketch](screenshot-sketch.png)

### 2. Time-Lapse Replay Mode (`1x` / `2x` / `4x`)

![PixelReplay Time-Lapse Replay](screenshot-replay.png)

### 3. 3D Book Tilt Perspective

![PixelReplay 3D Book Tilt](screenshot-booktilt.png)

## Features

- **16x16 Pure DOM Grid:** Built with CSS Grid (`grid-template-columns: repeat(16, 1fr)`) and single-container event delegation (`pointerdown`, `pointermove` on `#pixelgrid`, `pointerup`/`pointercancel` on `window`).
- **Open-Sketchbook Editorial Design:** Two-page cream folio spread over a warm terracotta desk, dotted-leader instrument index (`Brush`, `Paint Bucket`, `Eraser`), custom `<input type="color">` picker, and 12 pigment swatches.
- **Branching Undo / Redo Stack:** Full Undo (`Ctrl+Z`) and Redo (`Ctrl+Y` / `Ctrl+Shift+Z`) that groups continuous drag strokes and flood fills, and clears `redostack` on any new edit after undoing.
- **Time-Lapse Replay Mode:** Triggers a 3D book-page flip and replays every recorded paint action chronologically from a blank grid at `1x`, `2x`, or `4x` speed while locking user edits during playback.
- **Logical Bonus Features:**
  - **Mirror X Symmetry (`M`):** Paints symmetrically across the vertical center axis (`col -> 15 - col`) with a live dashed guide line, grouping both halves into one undoable/replayable stroke.
  - **Live 1:1 Sprite Preview:** Real-time `16x16` pixelated preview badge (`#previewcanvas`) synced to every paint, undo, redo, and replay frame.
  - **Alt+Click Eyedropper:** `Alt+Click` any painted cell to sample its pigment color immediately.
  - **Paint Bucket (`G`) & Export PNG (`512x512`):** 4-connected BFS flood fill and one-click crisp PNG export.
- **Interactive Motion Craft:** Rotating circular atelier stamp seal, architectural sunset grid backdrop, woven bookmark ribbon, Glass Shatter (`Shatter & Clear`), Book Flip on Replay, Book Tilt (`3D perspective` folio toggle), Silk Drape micro-perspective, and cursor Pigment Trail.
- **Persistence & Export:** Auto-saves `board`, `undostack`, `redostack`, and `replaylog` to `localStorage` (`pixelreplaystate`), and supports **Export PNG** (`512x512`).

---

## Data Structures

- `board`: `Array(256)` storing hex color strings (or `""` for blank cells).
- `undostack` / `redostack`: Arrays of grouped action objects `{ type: "stroke" | "fill" | "clear", changes: [{ idx, prev, next }, ...] }`.
- `replaylog`: Separate chronological array of `{ idx, color }` (or `{ clear: true }`) entries used exclusively for Time-Lapse Replay.

---

## README Questions

### Question 01
> *When I drag across 5 cells in one go, what exact data are you pushing to `undoStack`? And if my mouse moves over the same cell twice during that drag, how do you make sure you don't overwrite its original color?*

In `paintcell(idx, color)` (`script.js` lines 170–180) and `finishstroke()` (`script.js` lines 203–214):

1. When you drag across 5 cells in one go, `strokemap` (`Map`) collects one entry per unique cell index. On `pointerup`, `finishstroke()` filters out no-op edits (`ch.prev !== ch.next`) and pushes a **single grouped stroke object** to `undostack` via `recordaction`:
   ```js
   {
     type: "stroke",
     changes: [
       { idx: 18, prev: "", next: "#9b2c2c" },
       { idx: 19, prev: "", next: "#9b2c2c" },
       { idx: 20, prev: "", next: "#9b2c2c" },
       { idx: 21, prev: "", next: "#9b2c2c" },
       { idx: 22, prev: "", next: "#9b2c2c" }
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

Replay reads from a **separate chronological `replaylog`** array (populated in `recordaction`, `script.js` lines 193–202), rather than `undostack`, so undoing/redoing or clearing the board never corrupts the time-lapse timeline.

- **Changing speed (`1x`, `2x`, `4x`) mid-replay:** `stepreplay()` (`script.js` lines 287–307) computes the timeout delay dynamically on every frame using `Math.max(12, Math.round(64 / replayspeed))`. Clicking a speed button updates `replayspeed` immediately, so the next scheduled frame adopts the new speed without restarting playback.
- **Hitting `Clear Board` mid-replay:** `clearboard()` (`script.js` lines 329–350) calls `stopreplay()` first, which runs `clearTimeout(replaytimer)`, sets `isreplaying = false`, removes `.locked` from `#pixelgrid`, hides `#replaybar`, shatters painted cells, and then clears all 256 cells and saves cleanly to `localStorage`.

---

## Run Locally

Open `index.html` directly in a browser, or serve the folder statically:

```bash
python -m http.server 4174
```
