import type { VehicleType } from "@/lib/types";

/**
 * Side-on silhouettes used as placeholder artwork until real photos exist. Drawn on a
 * 240 × 84 grid, facing right. Each shape is a body outline (with wheel arches cut out),
 * window shapes drawn on top, and two wheels.
 */
type Shape = { body: string; windows: string[]; wheels: [number, number][]; wheelRadius: number };

const SHAPES: Record<VehicleType, Shape> = {
  car: {
    body:
      "M16 66 L14 55 C14 50 18 47 24 46 L58 43 C72 33 86 25 106 23 L140 23 C155 24 167 32 180 40 " +
      "L216 45 C224 47 228 51 228 57 L227 66 L199 66 A17 17 0 0 0 165 66 L75 66 " +
      "A17 17 0 0 0 41 66 Z",
    windows: [
      "M64 43 C76 35 88 29 105 28 L117 28 L117 43 Z",
      "M121 28 L139 28 C150 29 159 35 168 42 L121 43 Z",
    ],
    wheels: [
      [58, 66],
      [182, 66],
    ],
    wheelRadius: 13,
  },
  suv: {
    body:
      "M14 66 L12 48 C12 32 14 23 22 20 L150 18 C161 19 170 27 181 36 L218 40 " +
      "C226 42 229 47 229 54 L228 66 L198 66 A18 18 0 0 0 162 66 L78 66 A18 18 0 0 0 42 66 Z",
    windows: [
      "M23 24 L58 23 L58 37 L22 37 Z",
      "M62 23 L108 23 L108 37 L62 37 Z",
      "M112 23 L148 23 C157 24 164 30 171 37 L112 37 Z",
    ],
    wheels: [
      [60, 66],
      [180, 66],
    ],
    wheelRadius: 14,
  },
  truck: {
    body:
      "M10 66 L10 41 L98 41 L100 20 C101 17 103 16 106 16 L148 16 C158 17 166 25 175 34 " +
      "L220 38 C227 40 230 45 230 52 L229 66 L204 66 A18 18 0 0 0 168 66 L74 66 " +
      "A18 18 0 0 0 38 66 Z",
    windows: [
      "M108 21 L128 21 L128 34 L106 34 Z",
      "M132 21 L147 21 C155 22 161 27 167 34 L132 34 Z",
    ],
    wheels: [
      [56, 66],
      [186, 66],
    ],
    wheelRadius: 14,
  },
  van: {
    body:
      "M10 66 L10 20 C10 13 14 10 21 10 L168 10 C180 12 190 23 198 35 L222 41 " +
      "C228 43 230 47 230 53 L229 66 L204 66 A18 18 0 0 0 168 66 L72 66 A18 18 0 0 0 36 66 Z",
    windows: [
      "M24 16 L76 16 L76 34 L24 34 Z",
      "M82 16 L140 16 L140 34 L82 34 Z",
      "M146 16 L166 16 C176 18 184 25 190 34 L146 34 Z",
    ],
    wheels: [
      [54, 66],
      [186, 66],
    ],
    wheelRadius: 14,
  },
};

export function CarSilhouette({
  type,
  hue,
  className,
}: {
  type: VehicleType;
  hue: number;
  className?: string;
}) {
  const shape = SHAPES[type] ?? SHAPES.car;
  const r = shape.wheelRadius;

  return (
    <svg viewBox="0 0 240 84" aria-hidden="true" className={className}>
      <path d={shape.body} fill="#0b0c0f" fillOpacity={0.94} />
      {shape.windows.map((d) => (
        <path key={d} d={d} fill={`hsl(${hue} 45% 62%)`} fillOpacity={0.28} />
      ))}
      {shape.wheels.map(([cx, cy]) => (
        <g key={cx}>
          <circle cx={cx} cy={cy} r={r} fill="#0b0c0f" />
          <circle cx={cx} cy={cy} r={r * 0.5} fill={`hsl(${hue} 12% 34%)`} />
          <circle cx={cx} cy={cy} r={r * 0.16} fill="#0b0c0f" />
        </g>
      ))}
    </svg>
  );
}
