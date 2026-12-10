"use client";

import { motion, useReducedMotion } from "motion/react";
import { useId, type CSSProperties } from "react";

const SPRING_LIFT = { type: "spring", duration: 0.42, bounce: 0.14 } as const;
const SPRING_PLATE = { type: "spring", duration: 0.38, bounce: 0.12 } as const;

const COS30 = 0.8660254;
const SIN30 = 0.5;

interface ProjectionConfig {
  unit: number;
  cellA: number;
  cellB: number;
  originX: number;
  originY: number;
  su: number;
  sv: number;
  titleFontSize: number;
  sideFontSize: number;
}

const DESKTOP_PROJ: ProjectionConfig = {
  unit: 50,
  cellA: 50 * COS30,
  cellB: 50 * SIN30,
  originX: 320,
  originY: 148,
  su: 2.2,
  sv: 2.2,
  titleFontSize: 18.5,
  sideFontSize: 11.5,
};

const MOBILE_PROJ: ProjectionConfig = {
  unit: 40,
  cellA: 40 * COS30,
  cellB: 40 * SIN30,
  originX: 202,
  originY: 76,
  su: 2.05,
  sv: 2.05,
  titleFontSize: 14.5,
  sideFontSize: 10.5,
};

function iso(
  p: ProjectionConfig,
  u: number,
  v: number,
  z = 0
): [number, number] {
  return [p.originX + (u - v) * p.cellA, p.originY + (u + v) * p.cellB - z];
}

function pts(coords: [number, number][]): string {
  return coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
}

function tilePoints(
  p: ProjectionConfig,
  u: number,
  v: number,
  su = 1,
  sv = 1,
  z = 0
): string {
  return pts([
    iso(p, u, v, z),
    iso(p, u + su, v, z),
    iso(p, u + su, v + sv, z),
    iso(p, u, v + sv, z),
  ]);
}

function slabFaces(
  p: ProjectionConfig,
  u: number,
  v: number,
  su: number,
  sv: number,
  z: number,
  h: number
) {
  return {
    top: pts([
      iso(p, u, v, z + h),
      iso(p, u + su, v, z + h),
      iso(p, u + su, v + sv, z + h),
      iso(p, u, v + sv, z + h),
    ]),
    left: pts([
      iso(p, u, v + sv, z + h),
      iso(p, u + su, v + sv, z + h),
      iso(p, u + su, v + sv, z),
      iso(p, u, v + sv, z),
    ]),
    right: pts([
      iso(p, u + su, v, z + h),
      iso(p, u + su, v + sv, z + h),
      iso(p, u + su, v + sv, z),
      iso(p, u + su, v, z),
    ]),
  };
}

export interface StackSpec {
  id: string;
  num: string;
  title: string;
  model: string;
  detail: string;
  leftLabel: string;
  rightLabel: string;
  u: number;
  v: number;
  mobileU: number;
  mobileV: number;
}

// Left-to-right desktop order & compact 2-row S-flow mobile order:
// 01 Architect -> GATE -> 02 UI/UX -> 03 Core Code -> 04 Security -> Out to World
export const STACKS: readonly StackSpec[] = [
  {
    id: "architect",
    num: "01",
    title: "Architect",
    model: "Planning Models (Free / Custom)",
    detail: "Plans ARCHITECTURE.md and halts until you approve",
    leftLabel: "Planning AI",
    rightLabel: "SCHEMA.md",
    u: 0,
    v: 1.6,
    mobileU: 0,
    mobileV: 1.6,
  },
  {
    id: "uiux",
    num: "02",
    title: "UI / UX",
    model: "Gemini & UI Models (Free / Custom)",
    detail: "Builds responsive UI from your approved blueprint",
    leftLabel: "Gemini",
    rightLabel: "Components",
    u: 3.5,
    v: -1.9,
    mobileU: 3.5,
    mobileV: -1.9,
  },
  {
    id: "coding",
    num: "03",
    title: "Core Code",
    model: "Claude 3.5 Sonnet / Free Coding",
    detail: "Implements logic and runs tsc --noEmit + eslint [y/N]",
    leftLabel: "Claude 3.5",
    rightLabel: "tsc + eslint",
    u: 7.0,
    v: -5.4,
    mobileU: 4.9,
    mobileV: 6.5,
  },
  {
    id: "security",
    num: "04",
    title: "Security",
    model: "OWASP + Secret Scan",
    detail: "Audits diffs for leaked secrets, broken auth, and OWASP risks",
    leftLabel: "OWASP Scan",
    rightLabel: "0 critical",
    u: 10.5,
    v: -8.9,
    mobileU: 8.4,
    mobileV: 3.0,
  },
] as const;

export type PassStatus = "Approved" | "Running" | "Queued";

export function getStackStatus(index: number, activeIndex: number): PassStatus {
  if (index < activeIndex) return "Approved";
  if (index === activeIndex) return "Running";
  return "Queued";
}

interface PathTile {
  u: number;
  v: number;
  su: number;
  sv: number;
  stage: number;
  delay: string;
}

const DESKTOP_PATH_TILES: readonly PathTile[] = [
  // Stage 0: 01 Architect -> GATE -> 02 UI/UX
  { u: 2.3, v: 2.25, su: 0.85, sv: 0.9, stage: 0, delay: "0s" },
  { u: 3.25, v: 2.25, su: 0.85, sv: 0.9, stage: 0, delay: "0.14s" },
  { u: 3.9, v: 1.3, su: 0.85, sv: 0.9, stage: 0, delay: "0.28s" },
  { u: 3.9, v: 0.35, su: 0.85, sv: 0.9, stage: 0, delay: "0.42s" },
  // Stage 1: 02 UI/UX -> 03 Core Code
  { u: 5.8, v: -1.25, su: 0.85, sv: 0.9, stage: 1, delay: "0s" },
  { u: 6.75, v: -1.25, su: 0.85, sv: 0.9, stage: 1, delay: "0.14s" },
  { u: 7.4, v: -2.2, su: 0.85, sv: 0.9, stage: 1, delay: "0.28s" },
  { u: 7.4, v: -3.15, su: 0.85, sv: 0.9, stage: 1, delay: "0.42s" },
  // Stage 2: 03 Core Code -> 04 Security
  { u: 9.3, v: -4.75, su: 0.85, sv: 0.9, stage: 2, delay: "0s" },
  { u: 10.25, v: -4.75, su: 0.85, sv: 0.9, stage: 2, delay: "0.14s" },
  { u: 10.9, v: -5.7, su: 0.85, sv: 0.9, stage: 2, delay: "0.28s" },
  { u: 10.9, v: -6.65, su: 0.85, sv: 0.9, stage: 2, delay: "0.42s" },
  // Stage 3: 04 Security -> out into the world
  { u: 12.8, v: -8.25, su: 0.85, sv: 0.9, stage: 3, delay: "0s" },
  { u: 13.8, v: -8.25, su: 0.85, sv: 0.9, stage: 3, delay: "0.14s" },
  { u: 14.8, v: -8.25, su: 0.85, sv: 0.9, stage: 3, delay: "0.28s" },
  { u: 15.8, v: -8.25, su: 0.85, sv: 0.9, stage: 3, delay: "0.42s" },
];

const MOBILE_PATH_TILES: readonly PathTile[] = [
  // Stage 0 (Row 1): 01 Architect -> GATE -> 02 UI/UX
  { u: 2.15, v: 2.15, su: 0.8, sv: 0.85, stage: 0, delay: "0s" },
  { u: 3.05, v: 2.15, su: 0.8, sv: 0.85, stage: 0, delay: "0.14s" },
  { u: 3.7, v: 1.25, su: 0.8, sv: 0.85, stage: 0, delay: "0.28s" },
  { u: 3.7, v: 0.3, su: 0.8, sv: 0.85, stage: 0, delay: "0.42s" },
  // Stage 1 (Turn down from 02 -> 03)
  { u: 4.15, v: 0.45, su: 0.8, sv: 0.85, stage: 1, delay: "0s" },
  { u: 4.15, v: 1.5, su: 0.8, sv: 0.85, stage: 1, delay: "0.12s" },
  { u: 4.15, v: 2.55, su: 0.8, sv: 0.85, stage: 1, delay: "0.24s" },
  { u: 4.15, v: 3.6, su: 0.8, sv: 0.85, stage: 1, delay: "0.36s" },
  { u: 4.5, v: 4.65, su: 0.8, sv: 0.85, stage: 1, delay: "0.48s" },
  // Stage 2 (Row 2): 03 Core Code -> 04 Security
  { u: 7.05, v: 7.05, su: 0.8, sv: 0.85, stage: 2, delay: "0s" },
  { u: 7.95, v: 7.05, su: 0.8, sv: 0.85, stage: 2, delay: "0.14s" },
  { u: 8.6, v: 6.15, su: 0.8, sv: 0.85, stage: 2, delay: "0.28s" },
  { u: 8.6, v: 5.2, su: 0.8, sv: 0.85, stage: 2, delay: "0.42s" },
  // Stage 3 (Row 2): 04 Security -> out into the world
  { u: 10.6, v: 3.6, su: 0.72, sv: 0.8, stage: 3, delay: "0s" },
  { u: 11.4, v: 3.6, su: 0.72, sv: 0.8, stage: 3, delay: "0.14s" },
  { u: 12.2, v: 3.6, su: 0.72, sv: 0.8, stage: 3, delay: "0.28s" },
];

const DESKTOP_FLOOR_TILES: { u: number; v: number }[] = [];
for (let u = -8; u <= 18; u++) {
  for (let v = -14; v <= 10; v++) {
    const sum = u + v;
    const diff = u - v;
    if (sum >= -5 && sum <= 11 && diff >= -10 && diff <= 26) {
      DESKTOP_FLOOR_TILES.push({ u, v });
    }
  }
}

const MOBILE_FLOOR_TILES: { u: number; v: number }[] = [];
for (let u = -3; u <= 15; u++) {
  for (let v = -4; v <= 12; v++) {
    const sum = u + v;
    const diff = u - v;
    if (sum >= -1 && sum <= 16 && diff >= -5 && diff <= 11) {
      MOBILE_FLOOR_TILES.push({ u, v });
    }
  }
}

function IsometricStackBlock({
  proj,
  u,
  v,
  stack,
  status,
  isSelected,
  isHovered,
  prefersReduced,
  onHover,
  onSelect,
}: {
  proj: ProjectionConfig;
  u: number;
  v: number;
  stack: StackSpec;
  status: PassStatus;
  isSelected: boolean;
  isHovered: boolean;
  prefersReduced: boolean | null;
  onHover: (hovered: boolean) => void;
  onSelect: () => void;
}) {
  const expanded = isSelected || isHovered;
  const { su, sv, unit, titleFontSize, sideFontSize } = proj;
  const faceLen = su * unit;

  const liftY = prefersReduced ? 0 : expanded ? -11 : 0;
  const upperOffset = prefersReduced ? -9 : expanded ? -15 : -9;

  const baseSlab = slabFaces(proj, u, v, su, sv, 2.5, 7.5);
  const upperSlab = slabFaces(proj, u, v, su, sv, 4, 28);

  const topOrigin = iso(proj, u, v + sv, 32);
  const leftOrigin = iso(proj, u, v + sv, 32);
  const rightOrigin = iso(proj, u + su, v + sv, 32);

  const isHighlighted = expanded;
  const fillTop = isHighlighted
    ? "var(--iso-indigo-top)"
    : "var(--iso-neutral-top)";
  const fillLeft = isHighlighted
    ? "var(--iso-indigo-left)"
    : "var(--iso-neutral-left)";
  const fillRight = isHighlighted
    ? "var(--iso-indigo-right)"
    : "var(--iso-neutral-right)";
  const edgeStroke = isHighlighted
    ? "rgba(255,255,255,0.28)"
    : "var(--iso-neutral-stroke)";

  const titleInk = isHighlighted ? "var(--accent-solid-fg)" : "var(--text-primary)";
  const numInk = isHighlighted
    ? "rgba(255,255,255,0.86)"
    : status === "Approved"
      ? "var(--success-fg)"
      : "var(--accent)";
  const sideInk = isHighlighted
    ? "rgba(255,255,255,0.88)"
    : "var(--text-secondary)";
  const ruleStroke = isHighlighted
    ? "rgba(255,255,255,0.28)"
    : "var(--border-subtle)";

  return (
    <g
      role="button"
      tabIndex={0}
      className="ol-iso-module"
      aria-label={`Pass ${stack.num} ${stack.title} (${stack.model}, ${status})`}
      aria-pressed={isSelected}
      onClick={onSelect}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") onHover(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") onHover(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      style={{ cursor: "pointer", outline: "none" }}
    >
      <polygon
        points={tilePoints(proj, u - 0.12, v - 0.12, su + 0.24, sv + 0.24, 0)}
        fill="var(--iso-indigo-tile)"
        opacity={isHighlighted ? 0.85 : 0}
        style={{ transition: "opacity 200ms cubic-bezier(0.23, 1, 0.32, 1)" }}
      />
      <polygon
        className="ol-iso-focus-ring"
        points={tilePoints(proj, u - 0.2, v - 0.2, su + 0.4, sv + 0.4, 0.5)}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="2"
      />

      <motion.polygon
        initial={false}
        animate={{
          opacity: expanded ? 0.18 : 0.08,
          scale: expanded ? 0.96 : 1,
        }}
        transition={prefersReduced ? { duration: 0 } : SPRING_LIFT}
        points={tilePoints(proj, u + 0.1, v + 0.1, su, sv, 0.4)}
        fill="#000000"
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
      />

      <motion.g
        initial={false}
        animate={{ y: liftY }}
        whileTap={prefersReduced ? undefined : { y: liftY + 3.5 }}
        transition={prefersReduced ? { duration: 0 } : SPRING_LIFT}
      >
        <g>
          <polygon points={baseSlab.left} fill={fillLeft} stroke={edgeStroke} strokeWidth="0.7" />
          <polygon points={baseSlab.right} fill={fillRight} stroke={edgeStroke} strokeWidth="0.7" />
          <polygon points={baseSlab.top} fill={fillTop} stroke={edgeStroke} strokeWidth="0.7" />
        </g>

        <motion.g
          initial={false}
          animate={{ y: upperOffset }}
          transition={
            prefersReduced
              ? { duration: 0 }
              : { ...SPRING_PLATE, delay: expanded ? 0.02 : 0 }
          }
        >
          <polygon points={upperSlab.left} fill={fillLeft} stroke={edgeStroke} strokeWidth="0.8" />
          <polygon points={upperSlab.right} fill={fillRight} stroke={edgeStroke} strokeWidth="0.8" />
          <polygon points={upperSlab.top} fill={fillTop} stroke={edgeStroke} strokeWidth="0.9" />

          <g
            transform={`matrix(${COS30} -${SIN30} ${COS30} ${SIN30} ${topOrigin[0].toFixed(
              1
            )} ${topOrigin[1].toFixed(1)})`}
            style={{ pointerEvents: "none", userSelect: "none" }}
          >
            <text
              x="10"
              y="22"
              fill={numInk}
              fontSize="12"
              fontWeight="600"
              style={{
                fontFamily: "var(--font-mono)",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {stack.num}
            </text>

            <text
              x="10"
              y="54"
              fill={titleInk}
              fontSize={titleFontSize}
              fontWeight="700"
              style={{
                fontFamily: "var(--font-display)",
                letterSpacing: "-0.02em",
              }}
            >
              {stack.title}
            </text>

            <line
              x1="10"
              y1="71"
              x2={faceLen - 10}
              y2="71"
              stroke={ruleStroke}
              strokeWidth="1.2"
            />
          </g>

          <g
            transform={`matrix(${COS30} ${SIN30} 0 1 ${leftOrigin[0].toFixed(
              1
            )} ${leftOrigin[1].toFixed(1)})`}
            style={{ pointerEvents: "none", userSelect: "none" }}
          >
            <text
              x="12"
              y="18"
              fill={sideInk}
              fontSize={sideFontSize}
              fontWeight="500"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {stack.leftLabel}
            </text>
          </g>

          <g
            transform={`matrix(${COS30} -${SIN30} 0 1 ${rightOrigin[0].toFixed(
              1
            )} ${rightOrigin[1].toFixed(1)})`}
            style={{ pointerEvents: "none", userSelect: "none" }}
          >
            <text
              x="12"
              y="18"
              fill={sideInk}
              fontSize={sideFontSize - 0.5}
              fontWeight="500"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {stack.rightLabel}
            </text>
          </g>
        </motion.g>
      </motion.g>
    </g>
  );
}

function IsometricScene({
  className,
  viewBox,
  proj,
  floorTiles,
  pathTiles,
  gateU,
  gateV,
  useMobileCoords,
  activeIndex,
  hoveredIndex,
  prefersReduced,
  onHover,
  onSelect,
}: {
  className: string;
  viewBox: string;
  proj: ProjectionConfig;
  floorTiles: readonly { u: number; v: number }[];
  pathTiles: readonly PathTile[];
  gateU: number;
  gateV: number;
  useMobileCoords: boolean;
  activeIndex: number;
  hoveredIndex: number | null;
  prefersReduced: boolean | null;
  onHover: (index: number | null) => void;
  onSelect: (index: number) => void;
}) {
  const uid = useId();
  const maskId = `isoMask-${uid}`;
  const gradId = `isoGrad-${uid}`;
  const inspectedIndex = hoveredIndex ?? activeIndex;

  const gateFaces = slabFaces(proj, gateU, gateV, 0.72, 0.72, 1.5, 8);
  const gateTopOrigin = iso(proj, gateU, gateV + 0.72, 9.5);
  const gateApproved = inspectedIndex >= 1;

  const worldAnchor = useMobileCoords
    ? iso(proj, 12.2, 3.45, 16)
    : iso(proj, 15.9, -8.7, 16);

  return (
    <svg
      className={className}
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid meet"
      role="group"
      aria-label="Interactive sequential isometric pipeline: 01 Architect to 02 UI/UX to 03 Core Code to 04 Security and release"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="8%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="92%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <mask id={maskId}>
          <rect x="0" y="0" width="1440" height="520" fill={`url(#${gradId})`} />
        </mask>
      </defs>

      <g mask={`url(#${maskId})`} opacity={0.78}>
        {floorTiles.map(({ u, v }) => (
          <polygon
            key={`${u}-${v}`}
            points={tilePoints(proj, u, v, 1, 1, 0)}
            fill="var(--iso-floor-fill)"
            stroke="var(--iso-floor-stroke)"
            strokeWidth="0.75"
          />
        ))}
      </g>

      <g>
        {pathTiles.map((tile, idx) => {
          const isCurrentPulse = tile.stage === inspectedIndex;
          const isCompleted = tile.stage < inspectedIndex;
          const isSecurityShip = tile.stage === 3 && isCurrentPulse;

          return (
            <polygon
              key={idx}
              points={tilePoints(proj, tile.u, tile.v, tile.su, tile.sv, 0.5)}
              fill={isSecurityShip ? "var(--success-fg)" : "var(--accent)"}
              opacity={
                isCurrentPulse ? undefined : isCompleted ? 0.34 : 0.1
              }
              style={
                {
                  "--iso-delay": tile.delay,
                  transition: "opacity 220ms cubic-bezier(0.23, 1, 0.32, 1)",
                } as CSSProperties
              }
            />
          );
        })}
      </g>

      {/* Outbound destination label after Security pass */}
      <text
        x={worldAnchor[0]}
        y={worldAnchor[1]}
        fill={inspectedIndex === 3 ? "var(--success-fg)" : "var(--text-secondary)"}
        fontSize="10.5"
        fontWeight="600"
        textAnchor="end"
        style={{
          fontFamily: "var(--font-mono)",
          transition: "fill 200ms cubic-bezier(0.23, 1, 0.32, 1)",
          pointerEvents: "none",
          userSelect: "none",
        }}
      >
        SHIPPED
      </text>

      <IsometricStackBlock
        proj={proj}
        u={useMobileCoords ? STACKS[0].mobileU : STACKS[0].u}
        v={useMobileCoords ? STACKS[0].mobileV : STACKS[0].v}
        stack={STACKS[0]}
        status={getStackStatus(0, activeIndex)}
        isSelected={activeIndex === 0}
        isHovered={hoveredIndex === 0}
        prefersReduced={prefersReduced}
        onHover={(h) => onHover(h ? 0 : null)}
        onSelect={() => onSelect(0)}
      />

      {/* Blueprint approval GATE marker alongside the 01 -> 02 bridge */}
      <g aria-hidden="true">
        <polygon
          points={gateFaces.left}
          fill="var(--iso-neutral-left)"
          stroke="var(--iso-neutral-stroke)"
          strokeWidth="0.7"
        />
        <polygon
          points={gateFaces.right}
          fill="var(--iso-neutral-right)"
          stroke="var(--iso-neutral-stroke)"
          strokeWidth="0.7"
        />
        <polygon
          points={gateFaces.top}
          fill="var(--bg-surface)"
          stroke={gateApproved ? "var(--success-fg)" : "var(--accent)"}
          strokeWidth="1.2"
        />
        <g
          transform={`matrix(${COS30} -${SIN30} ${COS30} ${SIN30} ${gateTopOrigin[0].toFixed(
            1
          )} ${gateTopOrigin[1].toFixed(1)})`}
        >
          <text
            x="4"
            y="19"
            fill={gateApproved ? "var(--success-fg)" : "var(--accent)"}
            fontSize="8.5"
            fontWeight="600"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            GATE
          </text>
        </g>
      </g>

      <IsometricStackBlock
        proj={proj}
        u={useMobileCoords ? STACKS[1].mobileU : STACKS[1].u}
        v={useMobileCoords ? STACKS[1].mobileV : STACKS[1].v}
        stack={STACKS[1]}
        status={getStackStatus(1, activeIndex)}
        isSelected={activeIndex === 1}
        isHovered={hoveredIndex === 1}
        prefersReduced={prefersReduced}
        onHover={(h) => onHover(h ? 1 : null)}
        onSelect={() => onSelect(1)}
      />

      <IsometricStackBlock
        proj={proj}
        u={useMobileCoords ? STACKS[2].mobileU : STACKS[2].u}
        v={useMobileCoords ? STACKS[2].mobileV : STACKS[2].v}
        stack={STACKS[2]}
        status={getStackStatus(2, activeIndex)}
        isSelected={activeIndex === 2}
        isHovered={hoveredIndex === 2}
        prefersReduced={prefersReduced}
        onHover={(h) => onHover(h ? 2 : null)}
        onSelect={() => onSelect(2)}
      />

      <IsometricStackBlock
        proj={proj}
        u={useMobileCoords ? STACKS[3].mobileU : STACKS[3].u}
        v={useMobileCoords ? STACKS[3].mobileV : STACKS[3].v}
        stack={STACKS[3]}
        status={getStackStatus(3, activeIndex)}
        isSelected={activeIndex === 3}
        isHovered={hoveredIndex === 3}
        prefersReduced={prefersReduced}
        onHover={(h) => onHover(h ? 3 : null)}
        onSelect={() => onSelect(3)}
      />
    </svg>
  );
}

export function IsometricStackCanvas({
  activeIndex,
  hoveredIndex,
  onHover,
  onSelect,
}: {
  activeIndex: number;
  hoveredIndex: number | null;
  onHover: (index: number | null) => void;
  onSelect: (index: number) => void;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <>
      <IsometricScene
        className="ol-iso-svg-desktop"
        viewBox="0 80 1400 315"
        proj={DESKTOP_PROJ}
        floorTiles={DESKTOP_FLOOR_TILES}
        pathTiles={DESKTOP_PATH_TILES}
        gateU={3.48}
        gateV={3.3}
        useMobileCoords={false}
        activeIndex={activeIndex}
        hoveredIndex={hoveredIndex}
        prefersReduced={prefersReduced}
        onHover={onHover}
        onSelect={onSelect}
      />
      <IsometricScene
        className="ol-iso-svg-mobile"
        viewBox="24 28 508 405"
        proj={MOBILE_PROJ}
        floorTiles={MOBILE_FLOOR_TILES}
        pathTiles={MOBILE_PATH_TILES}
        gateU={2.65}
        gateV={2.95}
        useMobileCoords
        activeIndex={activeIndex}
        hoveredIndex={hoveredIndex}
        prefersReduced={prefersReduced}
        onHover={onHover}
        onSelect={onSelect}
      />
    </>
  );
}
