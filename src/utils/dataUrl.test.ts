import { describe, expect, it } from "vitest";
import { dataUrlToBlob } from "./dataUrl";

describe("dataUrlToBlob", () => {
    it("decodes the bytes and keeps the type", async () => {
        const blob = dataUrlToBlob("data:image/jpeg;base64," + btoa("\xff\xd8hello\xff\xd9"));
        expect(blob.type).toBe("image/jpeg");
        expect([...new Uint8Array(await blob.arrayBuffer())]).toEqual([0xff, 0xd8, 104, 101, 108, 108, 111, 0xff, 0xd9]);
    });

    it("handles a large image quickly", () => {
        const big = "data:image/jpeg;base64," + "A".repeat(8_000_000);
        expect(dataUrlToBlob(big).size).toBe(6_000_000);
    });

    it("refuses anything that is not a base64 data URL", () => {
        expect(() => dataUrlToBlob("data:text/plain,hi")).toThrow();
        expect(() => dataUrlToBlob("https://example.invalid/x.jpg")).toThrow();
    });
});
