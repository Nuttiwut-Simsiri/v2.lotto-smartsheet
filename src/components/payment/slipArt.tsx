// Decorations shared by the bill and the congratulation slips. Safe for
// html-to-image on iPad: plain SVG lines and see-through layers, no box-shadow,
// blur, filters, SVG <pattern> references or image backgrounds.

import { useLayoutEffect, useRef, useState } from "react";

/** An engraved rosette: ellipses turned around one centre. */
export function Rosette({ size, color, petals = 36, ratio = 0.42, width = 1 }: { size: number; color: string; petals?: number; ratio?: number; width?: number }) {
    const r = size / 2 - width;
    return (
        <svg width={size} height={size} viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`} aria-hidden style={{ display: "block" }}>
            <g fill="none" stroke={color} strokeWidth={width}>
                {Array.from({ length: petals }, (_, i) => (
                    <ellipse key={i} rx={r} ry={r * ratio} transform={`rotate(${(180 / petals) * i})`} />
                ))}
                <circle r={r} />
                <circle r={r * 0.62} />
                <circle r={r * ratio} />
            </g>
        </svg>
    );
}

export function Diamond({ color, size = 9 }: { color: string; size?: number }) {
    return <div aria-hidden style={{ width: size, height: size, backgroundColor: color, transform: "rotate(45deg)" }} />;
}

export function Ornament({ color, width = 110 }: { color: string; width?: number }) {
    return (
        <div className="flex items-center justify-center gap-4" aria-hidden>
            <div style={{ width, height: 1, backgroundColor: color }} />
            <Diamond color={color} />
            <div style={{ width, height: 1, backgroundColor: color }} />
        </div>
    );
}

/** A soft shadow made of see-through layers (box-shadow is not used, see above). */
export function SoftShadow({ radius, color = "rgba(80, 30, 25, 0.05)" }: { radius: number; color?: string }) {
    return (
        <>
            {[1, 2, 3, 4, 5, 6].map((k) => (
                <div
                    key={k}
                    aria-hidden
                    className="absolute"
                    style={{ left: -k * 2, right: -k * 2, top: 6 + k * 2, bottom: -(6 + k * 4), borderRadius: radius + k * 3, backgroundColor: color }}
                />
            ))}
        </>
    );
}

/** Scallop size: each half-disc is 2 × R wide and R tall. */
const R = 30;
/** Three arcs per half-disc, from the rim inwards (R, 0.68 R, 0.36 R). */
const RINGS = [30, 20.4, 10.8];
const num = (v: number) => +v.toFixed(1);

/**
 * Rows of half-discs with two inner arcs, every other row shifted by half a
 * disc, like fish scales (bill watermark, owner's choice P3, 2026-12-17).
 * Drawn as plain arcs rather than an SVG <pattern>, which html-to-image may not
 * carry over; the layer measures its own height so the arcs cover the slip.
 */
export function Scallops({ width, color, opacity }: { width: number; color: string; opacity: number }) {
    const ref = useRef<HTMLDivElement>(null);
    const [height, setHeight] = useState(0);
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        const measure = () => setHeight(Math.ceil(el.offsetHeight));
        measure();
        const watch = new ResizeObserver(measure);
        watch.observe(el);
        return () => watch.disconnect();
    }, []);

    let d = "";
    // row k has its base line at y = R * (k + 1); odd rows are shifted by R
    for (let k = 0; R * k < height; k++) {
        const y = R * (k + 1);
        const first = k % 2 ? 0 : R;
        for (const rr of RINGS) {
            d += `M${num(first - rr)} ${y}`;
            for (let cx = first; cx - R < width; cx += 2 * R) {
                d += `a${rr} ${rr} 0 0 1 ${num(2 * rr)} 0m${num(2 * R - 2 * rr)} 0`;
            }
        }
    }
    return (
        <div ref={ref} aria-hidden className="pointer-events-none absolute" style={{ inset: 0 }}>
            {height > 0 && (
                <svg width={width} height={height} style={{ display: "block" }}>
                    <path d={d} fill="none" stroke={color} strokeOpacity={opacity} strokeWidth={1} />
                </svg>
            )}
        </div>
    );
}
