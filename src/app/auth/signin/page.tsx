"use client"
import { signIn } from "next-auth/react"
import { ClipboardList } from "lucide-react"
import { ThemeToggle } from "@/components/layout/ThemeToggle"

/** Sign-in with Google. Only e-mail addresses on the allow-list in src/auth.ts get in. */
export default function SignInPage() {
    return (
        <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
            <div className="fixed right-3 top-3">
                <ThemeToggle />
            </div>
            <div className="w-full max-w-sm rounded-3xl border border-line bg-surface p-8 text-center shadow-raised">
                <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 text-accent">
                    <ClipboardList size={30} aria-hidden />
                </span>
                <h1 className="text-3xl text-ink">Lotto Smartsheet</h1>
                <p className="mt-2 text-ink-3">บันทึกรายการซื้อ สรุปยอด และตรวจรางวัล</p>

                <button
                    type="button"
                    onClick={() => signIn("google")}
                    className="mt-8 flex min-h-13 w-full items-center justify-center gap-3 rounded-xl border border-line-strong bg-surface-2 px-5 text-base font-semibold text-ink transition-colors hover:bg-surface-3"
                >
                    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
                        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
                        <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
                    </svg>
                    เข้าสู่ระบบด้วย Google
                </button>
                <p className="mt-4 text-sm text-ink-3">ใช้ได้เฉพาะบัญชีที่ได้รับอนุญาต</p>
            </div>
        </main>
    )
}
