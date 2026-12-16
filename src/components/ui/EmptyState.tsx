import { type ReactNode } from "react";
import { type LucideIcon } from "lucide-react";

/** Shown in place of a list that has nothing in it yet. */
export function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
    return (
        <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
            <span className="mb-1 flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-2 text-ink-3">
                <Icon size={24} aria-hidden />
            </span>
            <p className="font-semibold text-ink">{title}</p>
            {children && <div className="max-w-sm text-sm text-ink-3">{children}</div>}
        </div>
    );
}
