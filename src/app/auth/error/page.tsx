import Link from "next/link"
import { ShieldAlert } from "lucide-react"

// Auth.js sends failed sign-ins here (pages.error in src/auth.ts). Before
// Milestone 3 this page did not exist, so a refused account saw a 404.
export default async function AuthErrorPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
    const { error } = await searchParams
    const refused = error === "AccessDenied"
    return (
        <main className="flex min-h-dvh items-center justify-center px-4 py-10">
            <div className="w-full max-w-sm rounded-3xl border border-line bg-surface p-8 text-center shadow-raised">
                <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-danger/10 text-danger">
                    <ShieldAlert size={30} aria-hidden />
                </span>
                <h1 className="text-2xl text-ink">{refused ? "บัญชีนี้ไม่ได้รับอนุญาต" : "เข้าสู่ระบบไม่สำเร็จ"}</h1>
                <p className="mt-2 text-ink-3">
                    {refused ? "ลองเข้าสู่ระบบด้วยบัญชี Google ที่ได้รับอนุญาต" : "กรุณาลองใหม่อีกครั้ง"}
                </p>
                <Link
                    href="/auth/signin"
                    className="mt-8 flex min-h-12 w-full items-center justify-center rounded-xl bg-accent-solid px-5 font-semibold text-on-solid hover:bg-accent-solid-hover"
                >
                    กลับไปหน้าเข้าสู่ระบบ
                </Link>
            </div>
        </main>
    )
}
