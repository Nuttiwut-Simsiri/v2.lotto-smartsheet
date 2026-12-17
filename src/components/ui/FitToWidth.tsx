"use client"
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/**
 * Shows fixed-width content (the bill and congratulation slips) scaled down to
 * the space available, never up (Milestone 6, owner's choice). Only the
 * preview is scaled: the transform is on this wrapper, so a picture taken of
 * the content itself (html-to-image, as the share buttons do) keeps its full
 * size.
 */
export function FitToWidth({ width, children }: { width: number; children: ReactNode }) {
    const outer = useRef<HTMLDivElement>(null);
    const inner = useRef<HTMLDivElement>(null);
    const [fit, setFit] = useState<{ scale: number; height?: number }>({ scale: 1 });

    useLayoutEffect(() => {
        const o = outer.current, i = inner.current;
        if (!o || !i) return;
        const update = () => {
            const scale = Math.min(1, o.clientWidth / width);
            setFit({ scale, height: i.offsetHeight * scale });
        };
        const observer = new ResizeObserver(update);
        observer.observe(o);
        observer.observe(i);
        update();
        return () => observer.disconnect();
    }, [width]);

    return (
        <div ref={outer} className="w-full overflow-hidden" style={{ height: fit.height }}>
            <div
                ref={inner}
                style={{
                    width,
                    transform: fit.scale < 1 ? `scale(${fit.scale})` : undefined,
                    transformOrigin: "top left",
                    marginInline: fit.scale < 1 ? undefined : "auto",
                }}
            >
                {children}
            </div>
        </div>
    );
}
