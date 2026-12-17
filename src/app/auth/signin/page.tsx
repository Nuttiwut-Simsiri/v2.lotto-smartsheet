"use client"
import { signIn } from "next-auth/react"
import { Lock } from "lucide-react"
import { ThemeToggle } from "@/components/layout/ThemeToggle"

// Drawn like a page in a spiral notebook on a paper desk (owner's request
// 2026-12-17). Styles: .desk / .notebook-* in src/app/globals.css. Every line
// of text is 32px tall (leading-8) so it sits on the ruled lines.
const FEATURES = ["บันทึกรายการซื้อ", "สรุปยอด", "ตรวจรางวัล"]
const PEN = "#2552b0"
const PENCIL = "#66625a"

/** A box ticked in blue pen, a little crooked like a hand-drawn one. */
function Tick() {
    return (
        <span className="relative inline-block h-[18px] w-[18px] shrink-0 -rotate-3 rounded-[4px] border-2 border-[#2a2c35]" aria-hidden>
            <svg className="absolute -left-0.5 -top-2 h-6 w-6" viewBox="0 0 24 24" fill="none">
                <path d="M4.5 12.5 9 17.5 21 3.5" stroke={PEN} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        </span>
    )
}

/** A small star doodled in red pen in the margin. */
function Doodle() {
    return (
        <svg className="absolute left-[13px] top-[78px] h-6 w-6 -rotate-12" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
                d="M12 2.8 14.6 8.9 21 9.4 16.1 13.6 17.7 20 12 16.6 6.3 20 7.9 13.6 3 9.4 9.4 8.9Z"
                stroke="#c8423f" strokeOpacity="0.8" strokeWidth="1.6" strokeLinejoin="round"
            />
        </svg>
    )
}

/** A yellow pencil lying on the desk beside the notebook. */
function Pencil() {
    return (
        <svg
            className="pointer-events-none absolute -bottom-16 right-1 w-44 -rotate-[24deg]"
            viewBox="0 0 160 16"
            style={{ filter: "drop-shadow(2px 5px 3px rgb(0 0 0 / 0.28))" }}
            aria-hidden
        >
            <defs>
                <linearGradient id="pencil-ferrule" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#f2f2f4" />
                    <stop offset="0.5" stopColor="#a9abb3" />
                    <stop offset="1" stopColor="#d6d7dc" />
                </linearGradient>
            </defs>
            <rect x="1" y="1.5" width="14" height="13" rx="3.5" fill="#e59a98" />
            <rect x="12" y="0.8" width="14" height="14.4" fill="url(#pencil-ferrule)" />
            <path d="M16 1v14M20 1v14" stroke="#8d8f97" strokeWidth="0.8" />
            <rect x="26" y="1" width="100" height="14" fill="#f2c234" />
            <rect x="26" y="1" width="100" height="4.4" fill="#f8d96f" />
            <rect x="26" y="10.6" width="100" height="4.4" fill="#d9a41c" />
            <path d="M126 1 148 8 126 15Z" fill="#edcb98" />
            <path d="M141 5.8 148 8 141 10.2Z" fill="#3a3a40" />
        </svg>
    )
}

function GoogleMark() {
    return (
        <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
            <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
        </svg>
    )
}

/** Sign-in with Google. Only e-mail addresses on the allow-list in src/auth.ts get in. */
export default function SignInPage() {
    return (
        <main className="desk flex min-h-dvh flex-col items-center justify-center px-5 py-14">
            <div className="fixed right-3 top-3 z-10">
                <ThemeToggle />
            </div>

            <div className="relative w-full max-w-sm sm:max-w-md">
                {/* Sheets under the top page */}
                <div className="notebook-sheet absolute inset-x-1 -bottom-2 top-3 rotate-[1.6deg] rounded-md" aria-hidden />
                <div className="notebook-sheet absolute inset-x-0.5 -bottom-1 top-2 -rotate-[1deg] rounded-md" aria-hidden />

                <div className="notebook-paper relative rounded-md pb-8 pl-16 pr-6 pt-16">
                    <div className="notebook-spiral absolute -top-5 left-4 right-4 h-10" aria-hidden />
                    <Doodle />

                    <h1 className="text-[1.85rem] leading-8 min-[385px]:text-[2.1rem]">
                        <span className="notebook-marker">Lotto Smartsheet</span>
                    </h1>
                    <p className="mt-8 text-base font-medium leading-8" style={{ color: PENCIL }}>
                        สมุดจดหวยประจำร้าน
                    </p>

                    <ul className="text-[1.05rem] leading-8">
                        {FEATURES.map((f) => (
                            <li key={f} className="flex items-center gap-3">
                                <Tick />
                                {f}
                            </li>
                        ))}
                    </ul>

                    <div className="mt-8 flex h-16 items-center">
                        <button
                            type="button"
                            onClick={() => signIn("google")}
                            className="notebook-button flex h-12 w-full items-center justify-center gap-3 rounded-xl px-4 text-base font-semibold"
                        >
                            <GoogleMark />
                            เข้าสู่ระบบด้วย Google
                        </button>
                    </div>
                    <p className="flex items-center gap-1.5 text-sm leading-8" style={{ color: PENCIL }}>
                        <Lock size={14} aria-hidden />
                        ใช้ได้เฉพาะบัญชีที่ได้รับอนุญาต
                    </p>
                </div>
                <Pencil />
            </div>
        </main>
    )
}
