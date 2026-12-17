// Decorations shared by the bill and the congratulation slips. Safe for
// html-to-image on iPad: plain SVG lines and see-through layers, no box-shadow,
// blur or filters.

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
export function SoftShadow({ radius }: { radius: number }) {
    return (
        <>
            {[1, 2, 3, 4, 5, 6].map((k) => (
                <div
                    key={k}
                    aria-hidden
                    className="absolute"
                    style={{ left: -k * 2, right: -k * 2, top: 6 + k * 2, bottom: -(6 + k * 4), borderRadius: radius + k * 3, backgroundColor: "rgba(80, 30, 25, 0.05)" }}
                />
            ))}
        </>
    );
}

/**
 * A banknote-style rope: wavy lines, each a little out of step with the next,
 * so they twist around one another (used on the bill; the congratulation slip
 * uses the rosette).
 */
export function WaveBand({ width, height, color, lines = 12, waves = 3, stroke = 1 }: { width: number; height: number; color: string; lines?: number; waves?: number; stroke?: number }) {
    const mid = height / 2;
    const amp = height / 2 - stroke;
    const paths = Array.from({ length: lines }, (_, k) => {
        const phase = (2 * Math.PI * k) / lines;
        let d = "";
        for (let x = 0; x <= width; x += 4) {
            const t = (2 * Math.PI * waves * x) / width;
            // two waves mixed so the rope swells and narrows along its length
            const y = mid + amp * (0.7 * Math.sin(t + phase) + 0.3 * Math.sin(2 * t - phase));
            d += `${x === 0 ? "M" : "L"}${x} ${y.toFixed(1)}`;
        }
        return d;
    });
    return (
        <svg width={width} height={height} aria-hidden style={{ display: "block" }}>
            <g fill="none" stroke={color} strokeWidth={stroke}>
                {paths.map((d, i) => <path key={i} d={d} />)}
            </g>
        </svg>
    );
}
