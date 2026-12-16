"use client";

import { useMemo } from "react";
import useUser from "./useUser";
import usePayments from "./usePayments";
import useExam from "./exam/useExam";

export const FREE_MAX_QUESTIONS = 20;
export const FREE_MAX_DAILY_SESSIONS = 10;

const isSameCalendarDay = (dateString?: string | null): boolean => {
    if (!dateString) return false;
    const dt = new Date(dateString);
    if (isNaN(dt.getTime())) return false;
    const now = new Date();
    return (
        dt.getFullYear() === now.getFullYear() &&
        dt.getMonth() === now.getMonth() &&
        dt.getDate() === now.getDate()
    );
};

export default function useSubscription() {
    const { useGetProfile } = useUser();
    const { useGetMyPayments } = usePayments();
    const { useGetUserExaminations } = useExam();

    const { data: profileResponse, isLoading: isProfileLoading } = useGetProfile();
    const profile = profileResponse?.data;
    const userId =
        profile?.id ||
        (typeof window !== "undefined" ? localStorage.getItem("prepforauserid") : null) ||
        undefined;

    const { data: myPaymentsResponse, isLoading: isPaymentsLoading } = useGetMyPayments(
        { page: 1, limit: 20, status: "verified" },
        { enable: Boolean(userId) }
    );

    const { data: practiceExamsResponse } = useGetUserExaminations(
        {
            user_id: userId,
            type: "practice",
            page: 1,
            limit: 50,
        },
        {
            name: ["subscription_daily_practice_sessions", userId || ""],
            enable: Boolean(userId),
            pagination: false,
        }
    );

    const isPaywallEnabled = process.env.NEXT_PUBLIC_ENABLE_PAYWALL !== "false";

    const isPro = useMemo(() => {
        if (!isPaywallEnabled) return true;
        const verifiedPayments = myPaymentsResponse?.data || [];
        return verifiedPayments.some((payment) => {
            if (payment.status !== "verified") return false;
            const planName = payment.payment_plan?.name?.trim().toLowerCase();
            // Any verified non-free payment grants Pro access
            return planName !== "free";
        });
    }, [myPaymentsResponse, isPaywallEnabled]);

    const todayPracticeCount = useMemo(() => {
        const exams = practiceExamsResponse?.data || [];
        if (!Array.isArray(exams)) return 0;
        return exams.filter((exam) => isSameCalendarDay(exam.created_at)).length;
    }, [practiceExamsResponse]);

    const hasReachedDailySessionLimit =
        !isPro && todayPracticeCount >= FREE_MAX_DAILY_SESSIONS;

    const remainingDailySessions = isPro
        ? Infinity
        : Math.max(0, FREE_MAX_DAILY_SESSIONS - todayPracticeCount);

    return {
        isPro,
        isLoadingSubscription: isProfileLoading || isPaymentsLoading,
        todayPracticeCount,
        hasReachedDailySessionLimit,
        remainingDailySessions,
        userProfile: profile,
        userId,
    };
}
