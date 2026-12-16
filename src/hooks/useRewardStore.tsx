import { create } from 'zustand'
import { persist } from "zustand/middleware";
import { HPNumbersProps } from '@/types/rewards';

interface RewardnHPNumbersState {
    HPNumbers: HPNumbersProps;
    topTwoDigit: string;
    botTwoDigit: string;
    topThreeDigit: string;
    botThreeDigit1: string;
    botThreeDigit2: string;
    setHPN: (newNumbers: string, key: string) => void;
    setRewardDigit: (num: string, key: string) => void;
}

const RESULT_FIELD: Record<string, keyof RewardnHPNumbersState> = {
    top2digit: "topTwoDigit",
    bot2digit: "botTwoDigit",
    top3digit: "topThreeDigit",
    bot3digit1: "botThreeDigit1",
    bot3digit2: "botThreeDigit2",
};

export const useRewardnHPStore = create<RewardnHPNumbersState>()(
    persist(
        (set, get) => ({
            HPNumbers: {
                threeDigit: ["3 บน เต็ง โต๊ด", "", "/"],
                twoDigit: ["2 บน-ล่าง", "", "/"],
            },
            topTwoDigit: "",
            botTwoDigit: "",
            topThreeDigit: "",
            botThreeDigit1: "",
            botThreeDigit2: "",
            setRewardDigit: (num: string, key: string) => {
                const field = RESULT_FIELD[key];
                if (field) set({ [field]: num } as Partial<RewardnHPNumbersState>);
            },
            setHPN: (newNumbers: string, key: string) => {
                const formatted = newNumbers.split("\n").join(" ")
                const current = get().HPNumbers
                // Copy instead of mutating the stored arrays in place
                set({
                    HPNumbers: key == "3 บน เต็ง โต๊ด"
                        ? { ...current, threeDigit: [current.threeDigit[0], formatted, current.threeDigit[2]] }
                        : { ...current, twoDigit: [current.twoDigit[0], formatted, current.twoDigit[2]] },
                });
            },
        }), {
        name: "Reward&HPNumbers",
        version: 1,
        // v0 → v1: drop `rewards` (payout rates are fixed in src/domain/rates.ts)
        // and `allWinOrders` (the prize total is computed where it is shown).
        migrate: (persisted) => {
            const { rewards: _rewards, allWinOrders: _allWinOrders, ...rest } =
                (persisted ?? {}) as Record<string, unknown>;
            return rest as unknown as RewardnHPNumbersState;
        },
    }
    )
);
