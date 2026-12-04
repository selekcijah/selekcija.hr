"use client";

import { useEffect, useId, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from "motion/react";

import { NeuralBackground } from "./ui/NeuralBackground";
import { SectionHeader } from "./ui/SectionHeader";
import { usePrefersReducedMotion } from "./ui/usePrefersReducedMotion";
import { cn } from "./ui/cn";

const Particles = dynamic(() => import("./reactbits/Particles"), { ssr: false });

const CX = 210;
const VIEW_PAD = 28;
const TILT = 0.09;

const PALETTE = [
  { base: "#45d996", light: "#8ef0c2", dark: "#1c8f5c", capBack: "#23a36b", capFront: "#10583a", rim: "#b8f7d9", ink: "#062014" },
  { base: "#e9edf6", light: "#ffffff", dark: "#a9b2c7", capBack: "#c3c9d8", capFront: "#6f7890", rim: "#ffffff", ink: "#141b2b" },
  { base: "#227cff", light: "#6aa8ff", dark: "#0d47a8", capBack: "#1656c4", capFront: "#0a2f6e", rim: "#9cc4ff", ink: "#ffffff" },
  { base: "#bcc3ee", light: "#dadff9", dark: "#7f88c4", capBack: "#9ea6dc", capFront: "#4f5893", rim: "#e6e9fc", ink: "#141b2b" },
];

// Set to false to go back to the icon avatars.
const SHOW_FACES = true;
const WINNER_FACE = "/images/funnel-faces/winner.jpg";

const PEOPLE = [
  { x: 72, y: 32, r: 15, fill: "#227cff", photoFill: "#235daf", face: "/images/funnel-faces/face-1.jpg" },
  { x: 124, y: 18, r: 12, fill: "#c9ceda", glyph: "#3d4658", photoFill: "#d9dcef", face: "/images/funnel-faces/face-2.jpg" },
  { x: 176, y: 30, r: 14, fill: "#45d996", photoFill: "#69be97", face: "/images/funnel-faces/face-3.jpg" },
  { x: 228, y: 16, r: 11, fill: "#8e97ab", photoFill: "#daddf0", face: "/images/funnel-faces/face-4.jpg" },
  { x: 278, y: 28, r: 13, fill: "#ffffff", glyph: "#227cff", photoFill: "#fcf9f6", face: "/images/funnel-faces/face-5.jpg" },
  { x: 332, y: 40, r: 11, fill: "#5d667a", photoFill: "#235db1", face: "/images/funnel-faces/face-6.jpg" },
  { x: 52, y: 70, r: 12, fill: "#ffffff", glyph: "#5d667a", photoFill: "#fdfaf5", face: "/images/funnel-faces/face-7.jpg" },
  { x: 108, y: 80, r: 17, fill: "#45d996", photoFill: "#6bbf96", face: "/images/funnel-faces/face-8.jpg" },
  { x: 168, y: 72, r: 13, fill: "#ffffff", glyph: "#227cff", photoFill: "#fefaf5", face: "/images/funnel-faces/face-9.jpg" },
  { x: 226, y: 84, r: 16, fill: "#227cff", photoFill: "#235db1", face: "/images/funnel-faces/face-10.jpg" },
  { x: 292, y: 76, r: 12, fill: "#d5d9e6", glyph: "#3d4658", photoFill: "#d9dcef", face: "/images/funnel-faces/face-11.jpg" },
  {
    x: 348,
    y: 88,
    r: 13,
    fill: "#8e97ab",
    photoFill: "#6bbd98",
    face: "/images/funnel-faces/candidate-bald.jpg",
    faceZoom: 1.25,
    faceNudgeX: 0.02,
    faceNudgeY: -0.05,
  },
];

function buildLayout(count) {
  const total = Math.max(count, 1);
  const bandH = 64;
  const gap = 14;
  const startY = 150;
  const topW = 360;
  const endW = 104;
  const endY = startY + total * bandH + (total - 1) * gap;
  const widthAt = (y) => topW + (endW - topW) * ((y - startY) / (endY - startY));
  const bands = Array.from({ length: total }, (_, index) => {
    const y = startY + index * (bandH + gap);
    const top = widthAt(y);
    const bot = widthAt(y + bandH);
    return {
      index,
      y,
      h: bandH,
      top,
      bot,
      ryTop: top * TILT,
      ryBot: bot * TILT,
      tone: index % PALETTE.length,
      ...PALETTE[index % PALETTE.length],
    };
  });
  const last = bands[total - 1];
  const tipY = last.y + last.h + last.ryBot;
  const winnerY = tipY + 64;
  return { bands, tipY, winnerY, height: winnerY + 44 };
}

function bodyPath(band) {
  const y2 = band.y + band.h;
  const lt = CX - band.top / 2;
  const rt = CX + band.top / 2;
  const lb = CX - band.bot / 2;
  const rb = CX + band.bot / 2;
  return `M ${lt} ${band.y} A ${band.top / 2} ${band.ryTop} 0 0 0 ${rt} ${band.y} L ${rb} ${y2} A ${band.bot / 2} ${band.ryBot} 0 0 1 ${lb} ${y2} Z`;
}

const LABEL_SIZE = 15;
const LABEL_CHAR_WIDTH = 0.58;

function labelLines(label, maxWidth) {
  if (!label) return [];
  if (label.length * LABEL_SIZE * LABEL_CHAR_WIDTH <= maxWidth) return [label];
  const words = label.split(" ");
  if (words.length < 2) return [label];
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(" "), words.slice(mid).join(" ")];
}

function Defs({ uid }) {
  return (
    <defs>
      {PALETTE.map((tone, index) => (
        <g key={index}>
          <linearGradient id={`${uid}-body-${index}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={tone.dark} />
            <stop offset="0.3" stopColor={tone.light} />
            <stop offset="0.58" stopColor={tone.base} />
            <stop offset="1" stopColor={tone.dark} />
          </linearGradient>
          <linearGradient id={`${uid}-cap-${index}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={tone.capBack} />
            <stop offset="1" stopColor={tone.capFront} />
          </linearGradient>
        </g>
      ))}
      <radialGradient id={`${uid}-halo`}>
        <stop offset="0" stopColor="#227cff" stopOpacity="0.32" />
        <stop offset="1" stopColor="#227cff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-winner`}>
        <stop offset="0" stopColor="#45d996" stopOpacity="0.45" />
        <stop offset="1" stopColor="#45d996" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${uid}-stream`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8ef0c2" stopOpacity="0.9" />
        <stop offset="1" stopColor="#45d996" stopOpacity="0" />
      </linearGradient>
      <filter id={`${uid}-soft`} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="10" />
      </filter>
    </defs>
  );
}

function PersonGlyph({ x, y, r, fill, glyph = "#fff", face, photoFill, clipId, faceZoom = 1, faceNudgeX = 0, faceNudgeY = 0 }) {
  if (SHOW_FACES && face && clipId) {
    const size = r * 2 * faceZoom;
    const ix = x - size / 2 + faceNudgeX * r * 2;
    const iy = y - size / 2 + faceNudgeY * r * 2;
    return (
      <g>
        <clipPath id={clipId}>
          <circle cx={x} cy={y} r={r} />
        </clipPath>
        <circle cx={x} cy={y} r={r} fill={photoFill || fill} />
        <image
          href={face}
          x={ix}
          y={iy}
          width={size}
          height={size}
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${clipId})`}
        />
      </g>
    );
  }
  const s = r / 15;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={fill} />
      <g transform={`translate(${x} ${y}) scale(${s})`} fill={glyph}>
        <circle cx="0" cy="-3.4" r="3.15" />
        <path d="M-6.5 6.5a6.7 6.7 0 0 1 13 0z" />
      </g>
    </g>
  );
}

const DROP_ORDER = PEOPLE.map((person, index) => ({ index, d: Math.abs(person.x - CX) + Math.abs(person.y - 60) * 0.4 }))
  .sort((a, b) => b.d - a.d)
  .map((entry) => entry.index);

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => t * t * (3 - 2 * t);

function ScrollPerson({ progress, person, clipId, dropStart, dropEnd, openY }) {
  const drift = (v) => clamp01(v);
  const dropT = (v) => (dropEnd == null ? 0 : ease(clamp01((v - dropStart) / (dropEnd - dropStart))));
  const x = useTransform(progress, (v) => {
    const base = (CX - person.x) * 0.22 * drift(v);
    return base + (CX - person.x - base) * dropT(v);
  });
  const y = useTransform(progress, (v) => {
    const base = 10 * drift(v);
    return base + (openY - person.y - base) * dropT(v);
  });
  const scale = useTransform(progress, (v) => {
    const base = 1.4 - 0.45 * clamp01(v / 0.85);
    return base * (1 - 0.65 * dropT(v));
  });
  const opacity = useTransform(progress, (v) => 1 - clamp01((dropT(v) - 0.55) / 0.45));

  return (
    <motion.g style={{ x, y, scale, opacity, transformBox: "fill-box", transformOrigin: "center" }}>
      <PersonGlyph {...person} clipId={clipId} />
    </motion.g>
  );
}

function People({ progress, reduce, count, openY, uid }) {
  const steps = Math.max(count - 1, 0);
  const windowFor = (index) => {
    if (!steps) return { dropStart: null, dropEnd: null };
    const rank = DROP_ORDER.indexOf(index);
    const stage = 1 + Math.floor((rank * steps) / PEOPLE.length);
    const at = stage / steps;
    const stagger = (rank % 4) * 0.018;
    return { dropStart: at - 0.2 + stagger, dropEnd: at - 0.06 + stagger };
  };

  return (
    <g>
      {PEOPLE.map((person, index) =>
        reduce ? (
          <PersonGlyph key={`${person.x}-${person.y}`} {...person} clipId={`${uid}-face-${index}`} />
        ) : (
          <ScrollPerson
            key={`${person.x}-${person.y}`}
            progress={progress}
            person={person}
            clipId={`${uid}-face-${index}`}
            openY={openY}
            {...windowFor(index)}
          />
        ),
      )}
    </g>
  );
}

function Band({ band, label, uid }) {
  const labelY = band.y + (band.h + band.ryTop + band.ryBot) / 2;
  const midWidth = band.top + (band.bot - band.top) * Math.min(1, Math.max(0, (labelY - band.y) / band.h));
  const lines = labelLines(label, midWidth * 0.78);
  return (
    <>
      <ellipse cx={CX} cy={band.y} rx={band.top / 2} ry={band.ryTop} fill={`url(#${uid}-cap-${band.tone})`} />
      <path d={bodyPath(band)} fill={`url(#${uid}-body-${band.tone})`} />
      <path
        d={`M ${CX - band.top / 2} ${band.y} A ${band.top / 2} ${band.ryTop} 0 0 0 ${CX + band.top / 2} ${band.y}`}
        fill="none"
        stroke={band.rim}
        strokeOpacity="0.85"
        strokeWidth="1.5"
      />
      {lines.map((line, index) => {
        const centerY = labelY + (lines.length > 1 ? (index === 0 ? -9 : 9) : 0);
        const t = Math.min(1, Math.max(0, (centerY - band.y) / band.h));
        const w = band.top + (band.bot - band.top) * t;
        const ry = w * TILT;
        const arcY = centerY - ry;
        const id = `${uid}-label-${band.index}-${index}`;
        return (
          <g key={id}>
            <path id={id} d={`M ${CX - w / 2} ${arcY} A ${w / 2} ${ry} 0 0 0 ${CX + w / 2} ${arcY}`} fill="none" />
            <text
              textAnchor="middle"
              dominantBaseline="middle"
              fill={band.ink}
              fontSize={lines.length > 1 ? 14 : LABEL_SIZE}
              fontWeight="650"
              style={{ fontFamily: "inherit" }}
            >
              <textPath href={`#${id}`} startOffset="50%">
                {line}
              </textPath>
            </text>
          </g>
        );
      })}
    </>
  );
}

function ScrollBand({ progress, count, band, label, uid }) {
  const reveal = count <= 1 ? 1 : band.index / (count - 1);
  const opacity = useTransform(
    progress,
    band.index === 0 ? [0, 1] : [0, Math.max(0.06, reveal - 0.14), reveal],
    band.index === 0 ? [1, 1] : [0.22, 0.22, 1],
  );
  const focus = useTransform(progress, (v) => {
    if (count <= 1) return 1;
    const distance = Math.abs(v * (count - 1) - band.index);
    return ease(clamp01(1 - distance * 1.6));
  });
  const lift = useTransform(focus, (f) => -3 * f);
  const scaleX = useTransform(focus, (f) => 1 + 0.05 * f);
  return (
    <motion.g style={{ opacity, y: lift, scaleX, transformBox: "fill-box", transformOrigin: "center" }}>
      <Band band={band} label={label} uid={uid} />
    </motion.g>
  );
}

function Winner({ tipY, y, uid }) {
  return (
    <g>
      <line x1={CX} y1={tipY + 6} x2={CX} y2={y - 34} stroke={`url(#${uid}-stream)`} strokeWidth="2" strokeDasharray="2 6" strokeLinecap="round" />
      <circle cx={CX} cy={y} r="52" fill={`url(#${uid}-winner)`} />
      <PersonGlyph x={CX} y={y} r={26} fill="#227cff" photoFill="#235daf" face={WINNER_FACE} clipId={`${uid}-face-winner`} />
      <g transform={`translate(${CX + 18} ${y + 20})`}>
        <circle r="12" fill="#45d996" stroke="#040b1e" strokeWidth="3" />
        <path d="M-5 0.5 L-1.6 4.2 L5.4 -3.4" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
  );
}

function ScrollWinner({ progress, count, tip, y, uid }) {
  const start = count <= 1 ? 0 : Math.max(0, (count - 1.5) / (count - 1));
  const stageT = (v) => (count <= 1 ? 1 : clamp01((v - start) / (1 - start)));
  const travel = (v) => ease(clamp01(stageT(v) / 0.75));
  const startOffset = tip.y - 30 - y;
  const personY = useTransform(progress, (v) => startOffset * (1 - travel(v)));
  const personScale = useTransform(progress, (v) => 0.4 + 0.6 * travel(v));
  const glow = useTransform(progress, (v) => travel(v));
  const badge = useTransform(progress, (v) => ease(clamp01((stageT(v) - 0.72) / 0.28)));
  const opening = `M -200 ${tip.cy} L ${CX - tip.rx} ${tip.cy} A ${tip.rx} ${tip.ry} 0 0 0 ${CX + tip.rx} ${tip.cy} L 620 ${tip.cy} L 620 2000 L -200 2000 Z`;

  return (
    <g>
      <clipPath id={`${uid}-tip`}>
        <path d={opening} />
      </clipPath>
      <motion.line
        x1={CX}
        y1={tip.y + 6}
        x2={CX}
        y2={y - 34}
        stroke={`url(#${uid}-stream)`}
        strokeWidth="2"
        strokeDasharray="2 6"
        strokeLinecap="round"
        style={{ opacity: glow }}
      />
      <motion.circle cx={CX} cy={y} r="52" fill={`url(#${uid}-winner)`} style={{ opacity: glow }} />
      <g clipPath={`url(#${uid}-tip)`}>
        <motion.g style={{ y: personY, scale: personScale, transformBox: "fill-box", transformOrigin: "center" }}>
          <PersonGlyph x={CX} y={y} r={26} fill="#227cff" photoFill="#235daf" face={WINNER_FACE} clipId={`${uid}-face-winner`} />
        </motion.g>
      </g>
      <g transform={`translate(${CX + 18} ${y + 20})`}>
        <motion.g style={{ scale: badge, opacity: badge, transformBox: "fill-box", transformOrigin: "center" }}>
          <circle r="12" fill="#45d996" stroke="#040b1e" strokeWidth="3" />
          <path d="M-5 0.5 L-1.6 4.2 L5.4 -3.4" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </motion.g>
      </g>
    </g>
  );
}

function FunnelGraphic({ progress, labels, reduce, className }) {
  const uid = `funnel${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const { bands, tipY, winnerY, height } = buildLayout(labels.length);
  const ordered = [...bands].reverse();
  const midY = (bands[0].y + tipY) / 2;
  const mouth = { y: bands[0].y - 4, rx: bands[0].top / 2 - 2, ry: bands[0].ryTop };
  const lastBand = bands[bands.length - 1];
  const tip = { y: tipY, cy: lastBand.y + lastBand.h, rx: lastBand.bot / 2, ry: lastBand.ryBot };

  return (
    <svg
      viewBox={`0 ${-VIEW_PAD} 420 ${height + VIEW_PAD}`}
      overflow="visible"
      role="img"
      aria-hidden="true"
      className={cn("relative overflow-visible", className)}
    >
      <Defs uid={uid} />
      <ellipse cx={CX} cy={midY} rx="230" ry={(tipY - bands[0].y) / 1.4} fill={`url(#${uid}-halo)`} />
      <ellipse cx={CX} cy={tipY + 18} rx={bands[bands.length - 1].bot * 0.9} ry="10" fill="#000" opacity="0.45" filter={`url(#${uid}-soft)`} />
      {ordered.map((band) =>
        reduce ? (
          <g key={band.y}>
            <Band band={band} label={labels[band.index]} uid={uid} />
          </g>
        ) : (
          <ScrollBand key={band.y} progress={progress} count={bands.length} band={band} label={labels[band.index]} uid={uid} />
        ),
      )}
      <clipPath id={`${uid}-mouth`}>
        <path
          d={`M -200 -400 L 620 -400 L 620 ${mouth.y} L ${CX + mouth.rx} ${mouth.y} A ${mouth.rx} ${mouth.ry} 0 0 1 ${CX - mouth.rx} ${mouth.y} L -200 ${mouth.y} Z`}
        />
      </clipPath>
      <g clipPath={`url(#${uid}-mouth)`}>
        <People progress={progress} reduce={reduce} count={bands.length} openY={bands[0].y + bands[0].ryTop * 0.9} uid={uid} />
      </g>
      {reduce ? (
        <Winner tipY={tipY} y={winnerY} uid={uid} />
      ) : (
        <ScrollWinner progress={progress} count={bands.length} tip={tip} y={winnerY} uid={uid} />
      )}
    </svg>
  );
}

function AutoPlayFunnel({ labels, reduce, className }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const progress = useMotionValue(0);

  useEffect(() => {
    if (!inView || reduce) return;
    const controls = animate(progress, 1, { duration: 1.4 * Math.max(labels.length, 2), ease: "easeInOut", delay: 0.3 });
    return () => controls.stop();
  }, [inView, reduce, labels.length, progress]);

  return (
    <div ref={ref} className={className}>
      <FunnelGraphic progress={progress} labels={labels} reduce={reduce} className="h-auto w-full max-w-[440px]" />
    </div>
  );
}

/**
 * Pinned funnel. Stage titles and descriptions come from the slice.
 * The graphic stays on the right and fills in as the steps scroll past.
 */
export function PlatformFunnel({ slice }) {
  const trackRef = useRef(null);
  const reduce = usePrefersReducedMotion();
  const stages = (slice.primary.stages || [])
    .filter((stage) => stage.title || stage.description)
    .map((stage) => ({ title: stage.title || "", text: stage.description || "" }));
  const labels = stages.map((stage) => stage.title);
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });
  const [active, setActive] = useState(0);

  useMotionValueEvent(scrollYProgress, "change", (value) => {
    const last = Math.max(stages.length - 1, 0);
    const next = Math.min(last, Math.max(0, Math.round(value * last)));
    setActive((current) => (current === next ? current : next));
  });

  if (!stages.length) return null;

  return (
    <section data-slice-type={slice.slice_type} data-slice-variation={slice.variation} className="relative isolate py-20 md:py-28">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_72%_40%,rgba(34,124,255,0.2),transparent_62%),radial-gradient(ellipse_40%_40%_at_8%_90%,rgba(69,217,150,0.08),transparent_60%)]" />
        <div className="bg-grid absolute inset-0 opacity-50" />
      </div>
      <div className="mx-auto w-full max-w-[1240px] px-5 md:px-8">
        <SectionHeader heading={slice.primary.heading} autoMarker={1} className="mb-12 md:mb-16" />

        <AutoPlayFunnel labels={labels} reduce={reduce} className="mb-12 flex justify-center lg:hidden" />

        <div ref={trackRef} className="lg:grid lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:gap-6 xl:gap-12">
          <ol>
            {stages.map((stage, index) => (
              <li
                key={`${stage.title}-${index}`}
                className={cn(
                  "flex flex-col justify-center py-8 lg:py-0",
                  !reduce && "lg:min-h-[100vh]",
                  !reduce && "transition-opacity duration-500",
                  !reduce && index !== active && "lg:opacity-30",
                )}
              >
                <span className="mb-4 font-heading text-[13px] font-semibold tracking-[0.16em] text-primary">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {stage.title && (
                  <h3 className="max-w-[16ch] font-heading text-[32px] font-semibold leading-[1.15] tracking-[-0.03em] text-ink md:text-[44px]">
                    {stage.title}
                  </h3>
                )}
                {stage.text && <p className="mt-4 max-w-[36ch] text-[16px] leading-relaxed text-body md:text-[17px]">{stage.text}</p>}
              </li>
            ))}
          </ol>

          <div className="hidden lg:block">
            <div className="sticky top-0 flex h-screen items-center justify-center pt-12">
              <div
                aria-hidden
                className="pointer-events-none absolute -inset-x-24 inset-y-0 [mask-image:radial-gradient(ellipse_60%_55%_at_50%_55%,#000_35%,transparent_75%)]"
              >
                <div className="animate-glow absolute left-1/2 top-[52%] size-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/30 blur-[130px]" />
                {!reduce && (
                  <div className="absolute inset-0 opacity-70">
                    <Particles
                      particleCount={110}
                      particleSpread={10}
                      speed={0.06}
                      particleColors={["#227cff", "#45d996", "#ffffff"]}
                      particleBaseSize={70}
                      sizeRandomness={1}
                      alphaParticles
                      disableRotation={false}
                    />
                  </div>
                )}
                <NeuralBackground className="opacity-60" maxNodes={60} interactive={false} />
              </div>
              <FunnelGraphic
                progress={scrollYProgress}
                labels={labels}
                reduce={reduce}
                className="h-[min(680px,calc(100vh-8rem))] w-auto max-w-full"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
