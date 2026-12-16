import { type ReactNode } from "react";
import { type LucideIcon } from "lucide-react";

interface PageHeaderProps {
    icon: LucideIcon;
    title: string;
    subtitle?: string;
    /** Buttons shown beside the title (wrap under it on phones). */
    actions?: ReactNode;
}

/** Title block at the top of every page. */
export function PageHeader({ icon: Icon, title, subtitle, actions }: PageHeaderProps) {
    return (
        <header className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-3 md:mb-8">
            <div className="min-w-0">
                <div className="flex items-center gap-3">
                    <span className="icon-tile flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
                        <Icon size={22} aria-hidden />
                    </span>
                    <h1 className="text-2xl font-bold leading-tight text-ink md:text-3xl">{title}</h1>
                </div>
                {subtitle && <p className="mt-1.5 text-ink-3 md:ml-13">{subtitle}</p>}
            </div>
            {actions && <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">{actions}</div>}
        </header>
    );
}
