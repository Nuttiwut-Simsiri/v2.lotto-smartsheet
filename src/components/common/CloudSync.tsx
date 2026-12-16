"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"
import { startCloudSync } from "@/sync/cloudSync"

/**
 * Starts cloud sync on every signed-in page (it used to run only on the home
 * page, risk D7). Not on the sign-in pages.
 */
export function CloudSync() {
    const onAuthPage = usePathname()?.startsWith("/auth") ?? false

    useEffect(() => {
        if (onAuthPage) return
        return startCloudSync()
    }, [onAuthPage])

    return null
}
