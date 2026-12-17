/**
 * Turns a base64 data URL (from html-to-image) into a Blob without fetch():
 * fetch() on a large data URL (the ~6 MB congratulation image) never finished
 * in Chrome during testing (2026-12-17).
 */
export function dataUrlToBlob(dataUrl: string): Blob {
    const comma = dataUrl.indexOf(",");
    const header = dataUrl.slice(0, comma);
    if (comma < 0 || !/;base64$/.test(header)) throw new Error("not a base64 data URL");
    const type = header.slice(5, -";base64".length) || "application/octet-stream";
    const bin = atob(dataUrl.slice(comma + 1));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type });
}

/** Saves a file through a temporary blob link (a long data URL link can fail to download). */
export function downloadBlob(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.download = fileName;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
