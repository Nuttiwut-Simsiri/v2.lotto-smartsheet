"use client"
import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { IconButton } from "@/components/ui/Button";
import { applyTheme, currentTheme } from "./theme";

const subscribe = (onChange: () => void) => {
    window.addEventListener("themechange", onChange);
    return () => window.removeEventListener("themechange", onChange);
};

/** Switches between the dark theme and the paper (light) theme. */
export function ThemeToggle() {
    const theme = useSyncExternalStore(subscribe, currentTheme, () => "dark" as const);
    const next = theme === "dark" ? "light" : "dark";
    return (
        <IconButton
            aria-label={next === "light" ? "เปลี่ยนเป็นธีมสว่าง (กระดาษ)" : "เปลี่ยนเป็นธีมมืด"}
            onClick={() => applyTheme(next)}
        >
            {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
        </IconButton>
    );
}
