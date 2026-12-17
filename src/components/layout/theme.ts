// Theme (Milestone 3): "dark" (default, today's look) or "light" (paper tone).
// Saved per device in localStorage["theme"].

export type Theme = "dark" | "light";
export const THEME_KEY = "theme";
/** Browser toolbar colour per theme (same as --canvas in globals.css). */
export const THEME_COLOR: Record<Theme, string> = { dark: "#0c0c0e", light: "#e2e1dd" };

/**
 * Runs in <head> before the first paint, so the page never flashes the wrong
 * theme. Kept as a string: it must not depend on the app's JavaScript.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t!=="light"&&t!=="dark")t="dark";document.documentElement.dataset.theme=t;var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",t==="light"?"${THEME_COLOR.light}":"${THEME_COLOR.dark}")}catch(e){}})()`;

export function applyTheme(theme: Theme) {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[theme]);
    try {
        localStorage.setItem(THEME_KEY, theme);
    } catch {
        // private mode: the choice lasts for this page only
    }
    window.dispatchEvent(new Event("themechange"));
}

export const currentTheme = (): Theme =>
    typeof document !== "undefined" && document.documentElement.dataset.theme === "light" ? "light" : "dark";
