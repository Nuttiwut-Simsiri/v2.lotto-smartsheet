import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UNDO_MS, useUndoStore } from "./useUndoStore";

const undo = () => useUndoStore.getState();

beforeEach(() => {
  vi.useFakeTimers();
  useUndoStore.setState({ toast: null });
});
afterEach(() => vi.useRealTimers());

describe("undo bar", () => {
  it("runs the undo once and hides", () => {
    const fn = vi.fn();
    undo().show("ลบแล้ว", fn);
    undo().run();
    undo().run();
    expect(fn).toHaveBeenCalledTimes(1);
    expect(undo().toast).toBeNull();
  });

  it("hides by itself after UNDO_MS without running the undo", () => {
    const fn = vi.fn();
    undo().show("ลบแล้ว", fn);
    vi.advanceTimersByTime(UNDO_MS - 1);
    expect(undo().toast).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(undo().toast).toBeNull();
    expect(fn).not.toHaveBeenCalled();
  });

  it("a newer message replaces the older one and gets its own full time", () => {
    const first = vi.fn(), second = vi.fn();
    undo().show("หนึ่ง", first);
    vi.advanceTimersByTime(UNDO_MS - 100);
    undo().show("สอง", second);
    vi.advanceTimersByTime(200);
    expect(undo().toast?.message).toBe("สอง");
    undo().run();
    expect(second).toHaveBeenCalled();
    expect(first).not.toHaveBeenCalled();
  });
});
