/**
 * Look of the congratulation card by total prize (owner's idea, 2026-12-17;
 * colours in the spirit of an ivory and metal-card private-banking style):
 * under 1,000 → bronze (owner's Pantone Bronzer reference), 1,000–9,999 → silver, 10,000–99,999 → sand gold,
 * 100,000 and up → rosewood gold.
 * Display only: the prize itself comes from src/domain/prize.ts.
 */
export interface CongratsTier {
    level: 1 | 2 | 3 | 4;
    card: {
        /** Metal finish of the prize card. */
        finish: string;
        /** Colour of the fine engraved lines on the card. */
        engraving: string;
        ink: string;
        soft: string;
        edge: string;
    };
    kicker: string;
    headline: string;
    cheer: [string, string];
    callToAction: string;
}

/** The page around the card: the same ivory for every tier. */
export const CONGRATS_PAGE = {
    background: "#efe8e0",
    gradient: "radial-gradient(ellipse at 50% 0%, #fbf8f4 0%, #f1eae2 45%, #e6dccf 100%)",
    maroon: "#6e2027",
    ink: "#3d2523",
    muted: "#8b746a",
    line: "rgba(110, 32, 39, 0.18)",
    watermark: "rgba(110, 32, 39, 0.09)",
    bar: "linear-gradient(90deg, #5c171d 0%, #7e2a30 50%, #5c171d 100%)",
    barText: "#f7efe6",
    barGold: "#d9b779",
};

const BRONZE: CongratsTier = {
    level: 1,
    card: {
        finish: "linear-gradient(135deg, #b45a40 0%, #d4775a 34%, #c8694c 58%, #7b3a2b 100%)",
        engraving: "rgba(255, 214, 190, 0.32)",
        ink: "#3a140c",
        soft: "#5a2618",
        edge: "#9a4a33",
    },
    kicker: "LUCKY",
    headline: "ยินดีด้วยค่ะ โชคดีมาเยือนแล้ว",
    cheer: ["โชคเล็กๆ วันนี้ คือสัญญาณของโชคใหญ่", "งวดหน้าขอให้ปังกว่าเดิมนะคะ"],
    callToAction: "งวดหน้า มาลุ้นรางวัลใหญ่กันนะคะ",
};

const SILVER: CongratsTier = {
    level: 2,
    card: {
        finish: "linear-gradient(135deg, #f3f3f4 0%, #c9cacd 38%, #eeeeef 62%, #b5b7bb 100%)",
        engraving: "rgba(255, 255, 255, 0.55)",
        ink: "#5a1d22",
        soft: "#6f6467",
        edge: "#a9abaf",
    },
    kicker: "CONGRATULATIONS",
    headline: "ขอแสดงความยินดีด้วยค่ะ",
    cheer: ["โชคดีครั้งนี้ขอให้เป็นแค่จุดเริ่มต้น", "ขอให้รวยต่อเนื่อง ปังทุกงวดค่ะ"],
    callToAction: "งวดหน้า มาลุ้นด้วยกันอีกนะคะ",
};

const SAND_GOLD: CongratsTier = {
    level: 3,
    card: {
        finish: "linear-gradient(135deg, #f0dcae 0%, #c99d58 40%, #e8cf98 64%, #b98b45 100%)",
        engraving: "rgba(255, 244, 214, 0.5)",
        ink: "#4a2410",
        soft: "#6e4a2c",
        edge: "#b48a4c",
    },
    kicker: "BIG WIN",
    headline: "ยินดีด้วยกับโชคก้อนโตค่ะ",
    cheer: ["เฮงขนาดนี้ งวดหน้าต้องไม่พลาด", "ขอให้โชคดีต่อเนื่อง รวยยิ่งขึ้นไปค่ะ"],
    callToAction: "งวดหน้า มาต่อความปังกันนะคะ",
};

const ROSEWOOD: CongratsTier = {
    level: 4,
    card: {
        finish: "linear-gradient(135deg, #8a3a28 0%, #4d1912 42%, #7a3121 66%, #3f140e 100%)",
        engraving: "rgba(240, 190, 140, 0.22)",
        ink: "#f3d79c",
        soft: "#e4bfa0",
        edge: "#6b2a1c",
    },
    kicker: "JACKPOT",
    headline: "สุดยอดโชคใหญ่ ยินดีด้วยค่ะ",
    cheer: ["รางวัลใหญ่ขนาดนี้ ขอให้เป็นโชคที่ต่อยอดไม่รู้จบ", "ขอบคุณที่เลือกเสี่ยงโชคกับเรานะคะ"],
    callToAction: "งวดหน้า มาลุ้นแจ็กพอตกันอีกนะคะ",
};

export function congratsTier(totalPrize: number): CongratsTier {
    if (totalPrize >= 100_000) return ROSEWOOD;
    if (totalPrize >= 10_000) return SAND_GOLD;
    if (totalPrize >= 1_000) return SILVER;
    return BRONZE;
}
