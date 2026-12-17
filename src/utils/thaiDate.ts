/** "2 ธ.ค. 2569" (Thai short date), or "-" when there is no date. */
export const thaiShortDate = (ms?: number): string =>
    ms ? new Date(ms).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" }) : "-";
