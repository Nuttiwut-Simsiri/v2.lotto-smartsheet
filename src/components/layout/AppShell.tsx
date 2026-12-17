"use client"
import { type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, BarChart3, Trophy, Percent, History, type LucideIcon } from "lucide-react";
import { cx } from "@/components/ui/cx";
import { ThemeToggle } from "./ThemeToggle";
import { UserProfile, type ShellUser } from "./UserProfile";
import { SyncStatus } from "./SyncStatus";
import { UndoBar } from "@/components/ui/UndoBar";

export const NAV_ITEMS: ReadonlyArray<{ href: string; icon: LucideIcon; label: string }> = [
    { href: "/", icon: Home, label: "หน้าแรก" },
    { href: "/summary", icon: BarChart3, label: "สรุปยอด" },
    // Labels renamed in Milestone 6 (owner's choice); the addresses are unchanged.
    { href: "/rewards", icon: Percent, label: "อัตราจ่าย" },
    { href: "/payment", icon: Trophy, label: "ตรวจรางวัล" },
    { href: "/history", icon: History, label: "ประวัติ" },
];

const APP_NAME = "Lotto Smartsheet";

/**
 * Page frame for signed-in pages.
 * Phone: top bar + bottom tab bar. Tablet (md): side rail. Desktop (lg): sidebar.
 */
export function AppShell({ user, children }: { user: ShellUser | null; children: ReactNode }) {
    const pathname = usePathname() ?? "/";
    if (pathname.startsWith("/auth")) return <>{children}</>;
    const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

    return (
        <div className="min-h-dvh md:pl-24 lg:pl-60">
            <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-accent-solid focus:px-4 focus:py-2 focus:text-on-solid">
                ข้ามไปเนื้อหา
            </a>

            {/* Tablet rail / desktop sidebar */}
            <nav aria-label="เมนูหลัก" className="fixed inset-y-0 left-0 z-40 hidden w-24 flex-col border-r border-line bg-surface md:flex lg:w-60">
                <div className="flex h-16 items-center justify-center px-4 lg:justify-start">
                    <span className="hidden font-display text-xl text-ink lg:inline">{APP_NAME}</span>
                    <span className="font-display text-xl text-accent lg:hidden" aria-hidden>LS</span>
                </div>
                <ul className="flex flex-1 flex-col gap-1 px-2 lg:px-3">
                    {NAV_ITEMS.map(({ href, icon: Icon, label }) => {
                        const active = isActive(href);
                        return (
                            <li key={href}>
                                <Link
                                    href={href}
                                    aria-current={active ? "page" : undefined}
                                    className={cx(
                                        "flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-2 text-xs font-medium transition-colors",
                                        "lg:min-h-11 lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:text-base",
                                        active ? "bg-accent/10 text-accent" : "text-ink-3 hover:bg-surface-2 hover:text-ink",
                                    )}
                                >
                                    <Icon size={22} strokeWidth={active ? 2.4 : 2} aria-hidden />
                                    <span className="whitespace-nowrap">{label}</span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </nav>

            {/* Top bar */}
            <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur-sm pt-[env(safe-area-inset-top)]">
                <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 md:px-6 lg:px-8">
                    <span className="font-display text-lg text-ink md:hidden">{APP_NAME}</span>
                    <div className="ml-auto flex items-center gap-1">
                        <SyncStatus />
                        <ThemeToggle />
                        {user && <UserProfile user={user} />}
                    </div>
                </div>
            </header>

            <main id="main" className="mx-auto w-full max-w-6xl px-4 pb-28 pt-5 md:px-6 md:pb-12 md:pt-8 lg:px-8">
                {children}
            </main>

            <UndoBar />

            {/* Phone tab bar */}
            <nav aria-label="เมนูหลัก" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur-sm pb-[env(safe-area-inset-bottom)] md:hidden">
                <ul className="grid grid-cols-5">
                    {NAV_ITEMS.map(({ href, icon: Icon, label }) => {
                        const active = isActive(href);
                        return (
                            <li key={href}>
                                <Link
                                    href={href}
                                    aria-current={active ? "page" : undefined}
                                    className={cx(
                                        "flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium",
                                        active ? "text-accent" : "text-ink-3",
                                    )}
                                >
                                    <span className="tab-icon -my-1 flex h-8 w-14 items-center justify-center rounded-full transition-colors">
                                        <Icon size={24} strokeWidth={active ? 2.4 : 2} aria-hidden />
                                    </span>
                                    <span className="whitespace-nowrap">{label}</span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </nav>
        </div>
    );
}
