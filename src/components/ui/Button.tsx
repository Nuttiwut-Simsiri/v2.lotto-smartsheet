import { type ButtonHTMLAttributes, type Ref } from "react";
import { cx } from "./cx";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "danger-soft" | "success";
type Size = "md" | "lg";

const VARIANT: Record<Variant, string> = {
    primary: "btn-primary bg-accent-solid text-on-solid hover:bg-accent-solid-hover",
    secondary: "bg-surface-2 text-ink border border-line hover:bg-surface-3",
    ghost: "text-ink-2 hover:bg-surface-2 hover:text-ink",
    danger: "bg-danger-solid text-on-solid hover:brightness-110",
    "danger-soft": "bg-danger/10 text-danger hover:bg-danger/20",
    success: "bg-success-solid text-on-solid hover:brightness-110",
};

// Minimum 44 px high: comfortable touch target on phones.
const SIZE: Record<Size, string> = {
    md: "min-h-11 px-4 text-base gap-2",
    lg: "min-h-13 px-6 text-lg gap-2.5",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: Variant;
    size?: Size;
    ref?: Ref<HTMLButtonElement>;
}

export function Button({ variant = "secondary", size = "md", className, type = "button", ...rest }: ButtonProps) {
    return (
        <button
            type={type}
            className={cx(
                "inline-flex items-center justify-center rounded-xl font-semibold transition-colors",
                "active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100",
                VARIANT[variant],
                SIZE[size],
                className,
            )}
            {...rest}
        />
    );
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    /** Required: icon-only buttons need a spoken name. */
    "aria-label": string;
    variant?: "ghost" | "secondary" | "danger-soft";
    ref?: Ref<HTMLButtonElement>;
}

/** 44 × 44 px icon button. */
export function IconButton({ variant = "ghost", className, type = "button", ...rest }: IconButtonProps) {
    return (
        <button
            type={type}
            title={rest["aria-label"]}
            className={cx(
                "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors",
                "disabled:cursor-not-allowed disabled:opacity-50",
                VARIANT[variant],
                className,
            )}
            {...rest}
        />
    );
}
