"use client"
import { handleSignOut } from "@/actions/auth"
import { LogOut, User } from "lucide-react"
import { IconButton } from "@/components/ui/Button"

export interface ShellUser {
    name?: string | null
    email?: string | null
    image?: string | null
}

/** Avatar, name (wide screens) and sign-out, in the top bar. */
export function UserProfile({ user }: { user: ShellUser }) {
    return (
        <div className="flex items-center gap-2 pl-1">
            {user.image ? (
                // eslint-disable-next-line @next/next/no-img-element -- small Google avatar; next/image would need a remote-image config
                <img src={user.image} className="h-8 w-8 rounded-full border border-line" alt="" referrerPolicy="no-referrer" />
            ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/10 text-accent">
                    <User size={16} aria-hidden />
                </span>
            )}
            <span className="hidden max-w-40 truncate text-sm font-medium text-ink-2 lg:inline">{user.name}</span>
            <IconButton aria-label="ออกจากระบบ" onClick={() => handleSignOut()} className="hover:text-danger">
                <LogOut size={18} />
            </IconButton>
        </div>
    )
}
