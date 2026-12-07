import { useId } from "react";

// The Strongroom mark: a vault dial split into segments, three spokes (the
// owners) holding a keyhole shield. Drawn in currentColor on a 200x200 grid.
const R = 96, r = 79;
const ring = `M0 -${R}A${R} ${R} 0 1 1 0 ${R}A${R} ${R} 0 1 1 0 -${R}ZM0 -${r}A${r} ${r} 0 1 0 0 ${r}A${r} ${r} 0 1 0 0 -${r}Z`;
const shield = "M0 -47 L44 -31 L44 10 Q42 34 0 57 Q-42 34 -44 10 L-44 -31 Z";
const gaps: [number, number][] = [[90, 28], [270, 9], [0, 9], [180, 9]]; // [angle, width]
const ticks = [25, 57, 123, 155, 239, 301];

const Spoke = ({ a, r0, r1, w }: { a: number; r0: number; r1: number; w: number }) => (
  <rect x={-w / 2} y={-r1} width={w} height={r1 - r0} transform={`rotate(${90 - a})`} />
);

export function Mark({ size = 24, ticks: showTicks = true, className }: { size?: number; ticks?: boolean; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="-100 -100 200 200" className={className} aria-hidden>
      <defs>
        <mask id={`${id}r`}>
          <rect x="-100" y="-100" width="200" height="200" fill="#fff" />
          {gaps.map(([a, w]) => <rect key={a} x={-w / 2} y="-110" width={w} height="40" transform={`rotate(${90 - a})`} fill="#000" />)}
        </mask>
        <mask id={`${id}h`}>
          <rect x="-100" y="-100" width="200" height="200" fill="#fff" />
          <circle cx="0" cy="-12" r="16" fill="#000" />
          <path d="M-6.5 -2 L6.5 -2 L9 34 L-9 34 Z" fill="#000" />
        </mask>
      </defs>
      <g fill="currentColor">
        <path mask={`url(#${id}r)`} fillRule="evenodd" d={ring} />
        <Spoke a={90} r0={40} r1={R} w={15} />
        <Spoke a={210} r0={30} r1={r + 1} w={12} />
        <Spoke a={330} r0={30} r1={r + 1} w={12} />
        <path mask={`url(#${id}h)`} d={shield} />
        {showTicks && ticks.map((a) => <rect key={a} x="-2.2" y="-71" width="4.4" height="9" rx="1" transform={`rotate(${90 - a})`} />)}
      </g>
    </svg>
  );
}
