# 001 — Recreate hero loom background with higher visibility and text safe-zone

- **Status**: DONE
- **Commit**: `6173f66`
- **Severity**: LOW
- **Category**: Cohesion & tokens / Performance / Accessibility
- **Estimated scope**: 3 files (`app/globals.css`, `app/components/HeroLoomBackdrop.tsx`, `app/page.tsx`), ~170 lines

## Problem

The current hero loom background in `app/page.tsx:87-128` and `app/globals.css:24-32,189-216` is barely visible because short `6px` dashes (`1px` wide) sit behind a full-width top-to-bottom fade (`rgba(255, 255, 255, 0.55)` -> `#ffffff 96%` in light mode, `rgba(11, 13, 17, 0.42)` -> `#0b0d11 96%` in dark mode) that washes out the lines before they reach the middle of the hero:

```tsx
/* app/page.tsx:88-126 — current */
<svg
  aria-hidden="true"
  viewBox="0 0 1280 640"
  preserveAspectRatio="none"
  style={{
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
  }}
  fill="none"
  stroke="var(--loom-stroke)"
  strokeWidth="1"
  vectorEffect="non-scaling-stroke"
>
  <g style={{ opacity: "var(--loom-warp-opacity)" }}>
    <line x1="160" y1="0" x2="160" y2="640" />
    <line x1="480" y1="0" x2="480" y2="640" />
    <line x1="800" y1="0" x2="800" y2="640" />
    <line x1="1120" y1="0" x2="1120" y2="640" />
  </g>
  <g style={{ opacity: "var(--loom-weft-opacity)" }}>
    <line className="t1" x1="0" y1="80" x2="1280" y2="80" />
    <line className="t2" x1="0" y1="200" x2="1280" y2="200" />
    <line className="t3" x1="0" y1="320" x2="1280" y2="320" />
    <line className="t2" x1="0" y1="440" x2="1280" y2="440" />
    <line className="t1" x1="0" y1="560" x2="1280" y2="560" />
  </g>
</svg>

<div
  aria-hidden="true"
  style={{
    position: "absolute",
    inset: 0,
    background: "var(--hero-fade)",
  }}
/>
```

```css
/* app/globals.css:24-32, 189-216 — current */
--hero-fade: linear-gradient(
  to bottom,
  rgba(255, 255, 255, 0.55),
  #ffffff 96%
);
--loom-stroke: #3b46f1;
--loom-warp-opacity: 0.16;
--loom-weft-opacity: 0.4;

@keyframes thread {
  to {
    stroke-dashoffset: -240;
  }
}
.t1 { stroke-dasharray: 6 18; animation: thread 16s linear infinite; }
.t2 { stroke-dasharray: 6 18; animation: thread 24s linear infinite; }
.t3 { stroke-dasharray: 6 18; animation: thread 11s linear infinite; }
```

Simply raising line opacity across the whole hero would cut across the headline (`Four passes. No open ports.`) and secondary body copy (`--text-secondary`: `#5b6068` light / `#949ba8` dark), degrading legibility.

## Target

Replace the washed-out overlay and uniform 6px dashes with a two-part system that keeps text contrast untouched while making the loom weave clearly visible:

1. **Localized copy safe-zone mask (`--hero-fade` + `.ol-hero-safezone`)**:
   - Instead of fading the entire canvas uniformly from the top, use a two-layer mask:
     - Layer 1 (vertical edge taper): transparent through the top `62%` of the hero, fading smoothly to `var(--bg-canvas)` at `98%`.
     - Layer 2 (localized copy safe-zone on desktop / full soft shield on mobile): a soft elliptical backdrop centered behind the left hero text column (`24% 46%` on desktop) that preserves `>= 90%` solid `--bg-canvas` behind the headline, paragraph, and form while leaving the upper margin, center divider, right side around `PipelinePreviewCard`, and outer weave unobstructed.
2. **Dual-axis bidirectional loom shuttles (CSS keyframes only — zero main-thread JS loop)**:
   - Static structural warp (`7` vertical lines, `opacity: var(--loom-warp-opacity)`) and weft (`6` horizontal lines, `opacity: var(--loom-weft-opacity)`).
   - Bidirectional shuttle threads (`strokeWidth="1.75"`, `strokeLinecap="round"`, `opacity: var(--loom-shuttle-opacity)` — `0.78` light / `0.82` dark):
     - Horizontal weft shuttles alternating left-to-right and right-to-left (`stroke-dasharray: 56 184`, `animation: loomWeftForward 6.5s linear infinite` / `loomWeftReverse 8.5s linear infinite`, `stroke-dashoffset` travel `240` so loops are seamless).
     - Vertical warp shuttles on `x = 280, 640, 1000` (`stroke-dasharray: 42 198`, `animation: loomWarpForward 7.5s linear infinite` / `loomWarpReverse 9.5s linear infinite`).
   - Subtle crossing nodes (`r="2.5"`, `fill="var(--loom-stroke)"`) placed **only** outside the left copy zone (`(640, 192)`, `(840, 88)`, `(1000, 296)`, `(1160, 400)`), pulsing gently via `opacity` (`0.25 -> 0.85`) and `transform: scale(0.85) -> scale(1.2)` over `3.6s ease-in-out infinite`.
   - Under `@media (prefers-reduced-motion: reduce)`, all `.loom-weft-*`, `.loom-warp-*`, and `.loom-node` animations stop (`animation: none`), leaving a crisp static woven grid.

Exact target CSS tokens and keyframes:

```css
/* :root (light) */
--hero-fade: linear-gradient(
  to bottom,
  rgba(255, 255, 255, 0) 60%,
  #ffffff 98%
);
--hero-copy-shield: radial-gradient(
  ellipse 44% 64% at 24% 47%,
  rgba(255, 255, 255, 0.94) 0%,
  rgba(255, 255, 255, 0.72) 52%,
  rgba(255, 255, 255, 0) 100%
);
--loom-stroke: #3b46f1;
--loom-warp-opacity: 0.16;
--loom-weft-opacity: 0.12;
--loom-shuttle-opacity: 0.72;

/* Dark mode (:root:not([data-theme="light"]) in prefers-color-scheme: dark AND :root[data-theme="dark"]) */
--hero-fade: linear-gradient(
  to bottom,
  rgba(11, 13, 17, 0) 60%,
  #0b0d11 98%
);
--hero-copy-shield: radial-gradient(
  ellipse 44% 64% at 24% 47%,
  rgba(11, 13, 17, 0.92) 0%,
  rgba(11, 13, 17, 0.68) 52%,
  rgba(11, 13, 17, 0) 100%
);
--loom-stroke: #6c76ff;
--loom-warp-opacity: 0.2;
--loom-weft-opacity: 0.16;
--loom-shuttle-opacity: 0.78;
```

## Repo conventions to follow

- All color, opacity, and gradient theme tokens live in `app/globals.css` under `:root`, `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) }`, and `:root[data-theme="dark"]` (see `app/globals.css:3-103`).
- Hero backdrop elements stay non-interactive (`aria-hidden="true"`, `pointerEvents: "none"`) inside the `position: relative; overflow: hidden` hero wrapper in `app/page.tsx:87-128`.
- Continuous background motion uses CSS `@keyframes` (compositor-friendly `transform`, `opacity`, and SVG `stroke-dashoffset`) with `@media (prefers-reduced-motion: reduce)` disabling animations cleanly (`app/globals.css:210-216`).

## Steps

1. **Update theme tokens and loom keyframes in `app/globals.css`**:
   - In `:root` (`app/globals.css:24-31`), replace `--hero-fade`, `--loom-warp-opacity`, and `--loom-weft-opacity` with the target light tokens above and add `--hero-copy-shield` and `--loom-shuttle-opacity`.
   - In `@media (prefers-color-scheme: dark)` (`app/globals.css:57-64`) and `:root[data-theme="dark"]` (`app/globals.css:92-99`), apply the exact dark `--hero-fade`, `--hero-copy-shield`, `--loom-warp-opacity`, `--loom-weft-opacity`, and `--loom-shuttle-opacity` values above.
   - Replace `.t1`, `.t2`, `.t3` and `@keyframes thread` (`app/globals.css:189-216`) with:
     ```css
     @keyframes loomStreamForward {
       to {
         stroke-dashoffset: -240;
       }
     }

     @keyframes loomStreamReverse {
       to {
         stroke-dashoffset: 240;
       }
     }

     @keyframes loomNodePulse {
       0%,
       100% {
         opacity: 0.25;
         transform: scale(0.85);
       }
       50% {
         opacity: 0.85;
         transform: scale(1.2);
       }
     }

     .loom-weft-a {
       stroke-dasharray: 56 184;
       animation: loomStreamForward 6.5s linear infinite;
     }

     .loom-weft-b {
       stroke-dasharray: 44 196;
       animation: loomStreamReverse 8.5s linear infinite;
     }

     .loom-weft-c {
       stroke-dasharray: 64 176;
       animation: loomStreamForward 7.5s linear infinite;
     }

     .loom-warp-a {
       stroke-dasharray: 42 198;
       animation: loomStreamForward 8s linear infinite;
     }

     .loom-warp-b {
       stroke-dasharray: 42 198;
       animation: loomStreamReverse 9.5s linear infinite;
     }

     .loom-node {
       transform-box: fill-box;
       transform-origin: center;
       animation: loomNodePulse 3.6s ease-in-out infinite;
     }

     .loom-node-d1 {
       animation-delay: -1.2s;
     }

     .loom-node-d2 {
       animation-delay: -2.4s;
     }

     @media (max-width: 960px) {
       .ol-hero-copy-shield {
         background: radial-gradient(
           ellipse 86% 52% at 50% 26%,
           var(--bg-canvas) 0%,
           transparent 100%
         ) !important;
       }
     }

     @media (prefers-reduced-motion: reduce) {
       .loom-weft-a,
       .loom-weft-b,
       .loom-weft-c,
       .loom-warp-a,
       .loom-warp-b,
       .loom-node {
         animation: none;
       }
     }
     ```

2. **Create `app/components/HeroLoomBackdrop.tsx`**:
   - Server Component (no `"use client"` needed) rendering the SVG loom + copy-shield + bottom fade:
     ```tsx
     export function HeroLoomBackdrop() {
       return (
         <>
           <svg
             aria-hidden="true"
             viewBox="0 0 1280 640"
             preserveAspectRatio="none"
             style={{
               position: "absolute",
               inset: 0,
               width: "100%",
               height: "100%",
               pointerEvents: "none",
             }}
             fill="none"
             vectorEffect="non-scaling-stroke"
           >
             {/* Structural warp (vertical) */}
             <g
               stroke="var(--loom-stroke)"
               strokeWidth="1"
               style={{ opacity: "var(--loom-warp-opacity)" }}
             >
               <line x1="120" y1="0" x2="120" y2="640" />
               <line x1="280" y1="0" x2="280" y2="640" />
               <line x1="440" y1="0" x2="440" y2="640" />
               <line x1="640" y1="0" x2="640" y2="640" />
               <line x1="840" y1="0" x2="840" y2="640" />
               <line x1="1000" y1="0" x2="1000" y2="640" />
               <line x1="1160" y1="0" x2="1160" y2="640" />
             </g>

             {/* Structural weft (horizontal) */}
             <g
               stroke="var(--loom-stroke)"
               strokeWidth="1"
               style={{ opacity: "var(--loom-weft-opacity)" }}
             >
               <line x1="0" y1="88" x2="1280" y2="88" />
               <line x1="0" y1="192" x2="1280" y2="192" />
               <line x1="0" y1="296" x2="1280" y2="296" />
               <line x1="0" y1="400" x2="1280" y2="400" />
               <line x1="0" y1="504" x2="1280" y2="504" />
               <line x1="0" y1="592" x2="1280" y2="592" />
             </g>

             {/* Bidirectional vertical warp shuttles */}
             <g
               stroke="var(--loom-stroke)"
               strokeWidth="1.75"
               strokeLinecap="round"
               style={{ opacity: "var(--loom-shuttle-opacity)" }}
             >
               <line className="loom-warp-a" x1="280" y1="0" x2="280" y2="640" />
               <line className="loom-warp-b" x1="640" y1="0" x2="640" y2="640" />
               <line className="loom-warp-a" x1="1000" y1="0" x2="1000" y2="640" />
             </g>

             {/* Bidirectional horizontal weft shuttles */}
             <g
               stroke="var(--loom-stroke)"
               strokeWidth="1.75"
               strokeLinecap="round"
               style={{ opacity: "var(--loom-shuttle-opacity)" }}
             >
               <line className="loom-weft-a" x1="0" y1="88" x2="1280" y2="88" />
               <line className="loom-weft-b" x1="0" y1="192" x2="1280" y2="192" />
               <line className="loom-weft-c" x1="0" y1="296" x2="1280" y2="296" />
               <line className="loom-weft-b" x1="0" y1="400" x2="1280" y2="400" />
               <line className="loom-weft-a" x1="0" y1="504" x2="1280" y2="504" />
             </g>

             {/* Intersection glints placed outside the left text column */}
             <g fill="var(--loom-stroke)">
               <circle className="loom-node" cx="640" cy="192" r="2.5" />
               <circle className="loom-node loom-node-d1" cx="840" cy="88" r="2.5" />
               <circle className="loom-node loom-node-d2" cx="1000" cy="296" r="2.5" />
               <circle className="loom-node loom-node-d1" cx="1160" cy="400" r="2.5" />
             </g>
           </svg>

           {/* Localized copy safe-zone shield behind left hero text */}
           <div
             aria-hidden="true"
             className="ol-hero-copy-shield"
             style={{
               position: "absolute",
               inset: 0,
               pointerEvents: "none",
               background: "var(--hero-copy-shield)",
             }}
           />

           {/* Smooth bottom taper into #pipeline */}
           <div
             aria-hidden="true"
             style={{
               position: "absolute",
               inset: 0,
               pointerEvents: "none",
               background: "var(--hero-fade)",
             }}
           />
         </>
       );
     }
     ```

3. **Mount `<HeroLoomBackdrop />` in `app/page.tsx`**:
   - Import `HeroLoomBackdrop` from `./components/HeroLoomBackdrop`.
   - Replace the inline `<svg>` and fade `<div>` inside `<div style={{ position: "relative", overflow: "hidden" }}>` (`app/page.tsx:88-126`) with `<HeroLoomBackdrop />`.

## Boundaries

- Do NOT modify `app/components/ThemeToggle.tsx`, `app/components/AnimatedSections.tsx`, `app/components/PipelinePreviewCard.tsx`, `app/components/EarlyAccessContext.tsx`, `app/components/CopyCommandButton.tsx`, or `app/layout.tsx`.
- Do NOT add `blur()`, `backdrop-filter`, `box-shadow`, or JS `requestAnimationFrame` loops to the background.
- Do NOT add new npm dependencies.
- If `app/page.tsx` or `app/globals.css` has drifted from commit `6173f66`, inspect the diff before applying edits.

## Verification

- **Mechanical**: Run `pnpm lint && pnpm build` in `/home/shivang/openloom/landing`; both must exit with code `0` and zero TypeScript/ESLint errors.
- **Feel & Visibility Check**:
  - Open `/` in both **Light** and **Dark** modes at desktop (`1280x900`) and mobile (`390x844`):
    - Verify horizontal and vertical loom shuttles are clearly visible in the upper perimeter, center gap, and around `BUILD PIPELINE`, and taper cleanly before `#pipeline`.
    - Verify text contrast over the left column (`OPEN-CORE CLI`, `Four passes. No open ports.`, body paragraph, and `$ npx openloom@latest` strip) stays crisp with no lines cutting visibly across `--text-secondary` copy.
  - Toggle `prefers-reduced-motion: reduce` in DevTools Rendering panel and confirm all shuttles and nodes stop cleanly without hiding the static grid.
- **Done when**: Shuttles read clearly on both light (`#ffffff`) and dark (`#0b0d11`) canvases, text legibility behind the hero left column is preserved by `.ol-hero-copy-shield`, `pnpm lint && pnpm build` passes, and `prefers-reduced-motion` halts continuous motion.
