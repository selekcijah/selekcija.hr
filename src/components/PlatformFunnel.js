"use client";

import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useTransform } from "motion/react";

import { SectionHeader } from "./ui/SectionHeader";
import { usePrefersReducedMotion } from "./ui/usePrefersReducedMotion";
import { cn } from "./ui/cn";

const CX = 210;
const VIEW_PAD = 28;

const PALETTE = [
  { fill: "#227cff", ink: "#ffffff" },
  { fill: "#45d996", ink: "#07140f" },
  { fill: "#f5f7fb", ink: "#141b2b" },
  { fill: "#d7dced", ink: "#141b2b" },
];

const PEOPLE = [
  { x: 72, y: 32, r: 15, fill: "#227cff" },
  { x: 124, y: 18, r: 12, fill: "#c9ceda", glyph: "#3d4658" },
  { x: 176, y: 30, r: 14, fill: "#45d996" },
  { x: 228, y: 16, r: 11, fill: "#8e97ab" },
  { x: 278, y: 28, r: 13, fill: "#ffffff", glyph: "#227cff" },
  { x: 332, y: 40, r: 11, fill: "#5d667a" },
  { x: 52, y: 70, r: 12, fill: "#ffffff", glyph: "#5d667a" },
  { x: 108, y: 80, r: 17, fill: "#45d996" },
  { x: 168, y: 72, r: 13, fill: "#ffffff", glyph: "#227cff" },
  { x: 226, y: 84, r: 16, fill: "#227cff" },
  { x: 292, y: 76, r: 12, fill: "#d5d9e6", glyph: "#3d4658" },
  { x: 348, y: 88, r: 13, fill: "#8e97ab" },
];

function buildLayout(count) {
  const total = Math.max(count, 1);
  const bandH = 68;
  const gap = 12;
  const startY = 136;
  const topW = 364;
  const endW = 108;
  const endY = startY + total * bandH + (total - 1) * gap;
  const widthAt = (y) => topW + (endW - topW) * ((y - startY) / (endY - startY));
  const bands = Array.from({ length: total }, (_, index) => {
    const y = startY + index * (bandH + gap);
    return {
      top: widthAt(y),
      bot: widthAt(y + bandH),
      y,
      h: bandH,
      ...PALETTE[index % PALETTE.length],
    };
  });
  const last = bands[total - 1];
  const winnerY = last.y + last.h + 56;
  return { bands, winnerY, height: winnerY + 36 };
}

function bandPath(band) {
  const y2 = band.y + band.h;
  return `M ${CX - band.top / 2} ${band.y} L ${CX + band.top / 2} ${band.y} L ${CX + band.bot / 2} ${y2} L ${CX - band.bot / 2} ${y2} Z`;
}

function labelLines(label) {
  if (!label || label.length <= 16) return label ? [label] : [];
  const words = label.split(" ");
  if (words.length < 2) return [label];
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(" "), words.slice(mid).join(" ")];
}

function PersonGlyph({ x, y, r, fill, glyph = "#fff" }) {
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

function BandLabel({ band, label }) {
  const lines = labelLines(label);
  if (!lines.length) return null;
  const cy = band.y + band.h / 2;
  return (
    <text
      x={CX}
      y={lines.length > 1 ? cy - 8 : cy}
      textAnchor="middle"
      dominantBaseline="middle"
      fill={band.ink}
      fontSize={lines.length > 1 ? 14 : 15}
      fontWeight="650"
      style={{ fontFamily: "inherit" }}
    >
      {lines.map((line, index) => (
        <tspan key={`${line}-${index}`} x={CX} dy={index === 0 ? 0 : 18}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

function People() {
  return (
    <g>
      {PEOPLE.map((person) => (
        <PersonGlyph key={`${person.x}-${person.y}`} {...person} />
      ))}
    </g>
  );
}

function Winner({ y }) {
  return (
    <g>
      <PersonGlyph x={CX} y={y} r={26} fill="#227cff" />
      <g transform={`translate(${CX + 16} ${y + 22})`}>
        <circle r="12" fill="#45d996" />
        <path d="M-5 0.5 L-1.6 4.2 L5.4 -3.4" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
  );
}

function ScrollBand({ progress, index, count, band, label }) {
  const reveal = count <= 1 ? 1 : index / (count - 1);
  const opacity = useTransform(
    progress,
    index === 0 ? [0, 1] : [0, Math.max(0.06, reveal - 0.14), reveal],
    index === 0 ? [1, 1] : [0.22, 0.22, 1],
  );

  return (
    <motion.g style={{ opacity }}>
      <path d={bandPath(band)} fill={band.fill} />
      <BandLabel band={band} label={label} />
    </motion.g>
  );
}

function ScrollWinner({ progress, count, y }) {
  const start = count <= 1 ? 0 : Math.max(0, (count - 1.4) / (count - 1));
  const end = Math.max(start + 0.04, count <= 1 ? 0.04 : 1);
  const opacity = useTransform(progress, [start, end], [count <= 1 ? 1 : 0, 1]);
  const scale = useTransform(progress, [start, end], [count <= 1 ? 1 : 0.6, 1]);

  return (
    <motion.g style={{ opacity, scale, transformOrigin: `${CX}px ${y}px`, transformBox: "fill-box" }}>
      <Winner y={y} />
    </motion.g>
  );
}

function FunnelGraphic({ progress, labels, reduce }) {
  const { bands, winnerY, height } = buildLayout(labels.length);

  return (
    <svg
      viewBox={`0 ${-VIEW_PAD} 420 ${height + VIEW_PAD}`}
      overflow="visible"
      role="img"
      aria-hidden="true"
      className="h-[min(520px,calc(100vh-11rem))] w-auto max-w-full overflow-visible"
    >
      <People />
      {bands.map((band, index) =>
        reduce ? (
          <g key={band.y}>
            <path d={bandPath(band)} fill={band.fill} />
            <BandLabel band={band} label={labels[index]} />
          </g>
        ) : (
          <ScrollBand key={band.y} progress={progress} index={index} count={bands.length} band={band} label={labels[index]} />
        ),
      )}
      {reduce ? <Winner y={winnerY} /> : <ScrollWinner progress={progress} count={bands.length} y={winnerY} />}
    </svg>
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

        <div className="mb-12 flex justify-center lg:hidden">
          <FunnelGraphic labels={labels} reduce />
        </div>

        <div ref={trackRef} className="lg:grid lg:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)] lg:gap-8 xl:gap-16">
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
            <div className="sticky top-24 flex items-center justify-center overflow-visible py-6">
              <FunnelGraphic progress={scrollYProgress} labels={labels} reduce={reduce} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
