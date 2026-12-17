/**
 * Font size (px) that lets a formatted amount such as "1,250,000" fit a given
 * width, never above `max`. Bold digits are about 0.62 em wide and a comma about
 * 0.3 em (measured on the slip's font, rounded up so the text never overflows).
 */
export function fitAmount(text: string, width: number, max: number): number {
    const em = [...text].reduce((sum, ch) => sum + (ch === "," || ch === "." ? 0.3 : 0.62), 0);
    return em > 0 ? Math.min(max, Math.floor(width / em)) : max;
}
