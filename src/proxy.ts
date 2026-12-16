import { auth } from "@/auth"
import { NextResponse } from "next/server"

export default auth((req) => {
    // Require a user: when Auth.js has a configuration error, req.auth is an
    // error object rather than null, and `!!req.auth` let every page through.
    const isLoggedIn = !!req.auth?.user
    const isOnAuthPage = req.nextUrl.pathname.startsWith("/auth")
    const isApiAuthRoute = req.nextUrl.pathname.startsWith("/api/auth")

    if (isApiAuthRoute) return NextResponse.next()

    if (isOnAuthPage) {
        if (isLoggedIn) {
            return NextResponse.redirect(new URL("/", req.nextUrl))
        }
        return NextResponse.next()
    }

    if (!isLoggedIn) {
        return NextResponse.redirect(new URL("/auth/signin", req.nextUrl))
    }

    return NextResponse.next()
})

export const config = {
    matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
}
