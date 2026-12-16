import { create } from "zustand";

/** How long the "เลิกทำ" bar stays up. */
export const UNDO_MS = 8000;

interface UndoToast {
    key: number;
    message: string;
    undo: () => void;
}

interface UndoState {
    toast: UndoToast | null;
    /** Shows `message` with a "เลิกทำ" button that calls `undo` (replaces any earlier one). */
    show: (message: string, undo: () => void) => void;
    /** Runs the undo and hides the bar. */
    run: () => void;
    dismiss: () => void;
}

let timer: ReturnType<typeof setTimeout> | undefined;

/** One undo at a time for deletes and edits (not persisted). */
export const useUndoStore = create<UndoState>()((set, get) => ({
    toast: null,
    show: (message, undo) => {
        clearTimeout(timer);
        const key = Date.now();
        set({ toast: { key, message, undo } });
        timer = setTimeout(() => {
            if (get().toast?.key === key) set({ toast: null });
        }, UNDO_MS);
    },
    run: () => {
        const toast = get().toast;
        if (!toast) return;
        clearTimeout(timer);
        set({ toast: null });
        toast.undo();
    },
    dismiss: () => {
        clearTimeout(timer);
        set({ toast: null });
    },
}));
