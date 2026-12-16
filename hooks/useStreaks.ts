"use client";

import { URLS } from "@/config/urls";
import { useFetchDataNoCache } from "./useFetchData";
import { IStreakHistoryReturn, IStreakSummaryReturn } from "@/types/streak";

export interface UseStreakSummaryParams {
    mode?: "practice" | "mock" | string;
    exam_type?: string;
    pass_percentage?: number;
}

export interface UseStreakHistoryParams extends UseStreakSummaryParams {
    days?: number;
}

const useStreaks = () => {
    const useGetMyStreakSummary = (
        params?: UseStreakSummaryParams,
        options?: {
            name?: string[];
            enable?: boolean;
        }
    ) => {
        const cleanParams: Record<string, unknown> = {};
        if (params) {
            Object.entries(params).forEach(([key, val]) => {
                if (val !== undefined && val !== null && val !== "") {
                    cleanParams[key] = val;
                }
            });
        }

        return useFetchDataNoCache<IStreakSummaryReturn>({
            endpoint: URLS.STREAKS_ME,
            name: options?.name ?? ["streaks_me", JSON.stringify(cleanParams)],
            params: cleanParams,
            enable: options?.enable ?? true,
        });
    };

    const useGetMyStreakHistory = (
        params?: UseStreakHistoryParams,
        options?: {
            name?: string[];
            enable?: boolean;
        }
    ) => {
        const cleanParams: Record<string, unknown> = {
            days: params?.days ?? 14,
        };
        if (params?.mode) cleanParams.mode = params.mode;
        if (params?.exam_type) cleanParams.exam_type = params.exam_type;
        if (params?.pass_percentage !== undefined) {
            cleanParams.pass_percentage = params.pass_percentage;
        }

        return useFetchDataNoCache<IStreakHistoryReturn>({
            endpoint: URLS.STREAKS_ME_HISTORY,
            name: options?.name ?? ["streaks_me_history", JSON.stringify(cleanParams)],
            params: cleanParams,
            enable: options?.enable ?? true,
        });
    };

    return {
        useGetMyStreakSummary,
        useGetMyStreakHistory,
    };
};

export default useStreaks;
