"use client";

import { useState, useMemo, useEffect } from "react";
import {
    PerformanceStats,
    PerformanceInsight,
    SubjectPerformanceCard,
    LeaderboardSection,
    LeaderboardUser,
} from "@/components/feature";
import useLeaderboard from "@/hooks/useLeaderboard";
import useUser from "@/hooks/useUser";
import useAnalytics from "@/hooks/useAnalytics";
import useBadges from "@/hooks/useBadges";
import useStreaks from "@/hooks/useStreaks";
import useSubscription from "@/hooks/useSubscription";
import { usePaywall } from "@/components/feature/dashboard/paywallContext";
import { useDashboardExam } from "@/components/feature/dashboard/dashboardContext";

export default function PerformancePage() {
    const { selectedExam: navbarExam } = useDashboardExam();
    const [activeExam, setActiveExam] = useState<string>("jamb");
    const [selectedType, setSelectedType] = useState<string>("");
    const [insightDays, setInsightDays] = useState<number>(14);

    // Sync initial exam filter from dashboard navbar
    useEffect(() => {
        if (navbarExam) {
            const clean = navbarExam.toLowerCase();
            setActiveExam(clean === "utme" ? "jamb" : clean);
        }
    }, [navbarExam]);

    const { useGetProfile } = useUser();
    const { data: userProfile } = useGetProfile();
    const userId =
        userProfile?.data?.id ||
        (typeof window !== "undefined" ? localStorage.getItem("prepforauserid") : null) ||
        undefined;

    const { useGetLeaderboard, useGetMyLeaderboardRank } = useLeaderboard();
    const { useGetGlobalPerformance } = useAnalytics();
    const { useGetMyBadges, useGetAllBadges } = useBadges();
    const { useGetMyStreakSummary, useGetMyStreakHistory } = useStreaks();
    const { isPro } = useSubscription();
    const { openPaywall } = usePaywall();

    // 1. Fetch Global Exam Performance (GET /analytics/performance/global)
    const {
        data: globalPerformanceResponse,
        isLoading: isGlobalPerformanceLoading,
    } = useGetGlobalPerformance({
        type: selectedType ? (selectedType as "practice" | "mock") : undefined,
    });

    // 2. Fetch User's Badges (GET /badges/me) and all system badges (GET /badges)
    const { data: myBadgesResponse } = useGetMyBadges({
        enable: Boolean(userId),
    });
    const { data: allBadgesResponse } = useGetAllBadges();

    // 3. Fetch User's Streak Summary (GET /streaks/me) & Streak History (GET /streaks/me/history)
    const { data: streakSummaryResponse } = useGetMyStreakSummary(
        {
            mode: selectedType || undefined,
        },
        { enable: Boolean(userId) }
    );

    const {
        data: streakHistoryResponse,
        isLoading: isStreakHistoryLoading,
    } = useGetMyStreakHistory(
        {
            days: insightDays,
            mode: selectedType || undefined,
        },
        { enable: Boolean(userId) }
    );

    const userBadges = useMemo(() => myBadgesResponse?.data || [], [myBadgesResponse]);
    const allBadges = useMemo(() => allBadgesResponse?.data || [], [allBadgesResponse]);
    const streakSummary = streakSummaryResponse?.data || null;
    const streakHistory = streakHistoryResponse?.data || null;
    const globalPerformanceData = globalPerformanceResponse?.data || null;

    // 4. Fetch Leaderboard (Top PrepChamps) for activeExam
    const {
        data: leaderboardResponse,
        isLoading: isLeaderboardLoading,
        isFetching: isLeaderboardFetching,
    } = useGetLeaderboard(
        {
            exam_type: activeExam,
            type: selectedType || undefined,
            user_id: userId,
            page: 1,
            limit: 10,
        },
        {
            name: ["leaderboard", activeExam, selectedType, userId || ""],
            enable: Boolean(activeExam),
        }
    );

    // 5. Fetch authenticated user's leaderboard rank (GET /leaderboard/me)
    const { data: myRankResponse } = useGetMyLeaderboardRank(
        {
            exam_type: activeExam,
            type: selectedType || undefined,
        },
        {
            name: ["leaderboard_me", activeExam, selectedType],
            enable: Boolean(activeExam),
        }
    );

    // Format Top 10 Leaderboard users
    const leaderboardUsers: LeaderboardUser[] = useMemo(() => {
        const entries = leaderboardResponse?.data?.entries;
        if (Array.isArray(entries) && entries.length > 0) {
            return entries.map((entry) => {
                const fullName =
                    [entry.first_name, entry.last_name].filter(Boolean).join(" ") ||
                    "PrepChamp";
                return {
                    rank: entry.rank,
                    name: fullName,
                    points: entry.prep_points ?? 0,
                    avatarUrl: entry.profile_picture || undefined,
                    university: entry.university,
                    state: entry.state,
                    isCurrentUser: Boolean(userId && entry.user_id === userId),
                    bestScore: entry.best_score,
                    averageScore: entry.average_score,
                    totalExams: entry.total_exams,
                };
            });
        }
        return [];
    }, [leaderboardResponse, userId]);

    // Current user's ranking details
    const currentUserData: LeaderboardUser | null = useMemo(() => {
        const rawCurrentUser =
            leaderboardResponse?.data?.current_user || myRankResponse?.data;
        if (!rawCurrentUser) return null;

        const fullName =
            [rawCurrentUser.first_name, rawCurrentUser.last_name]
                .filter(Boolean)
                .join(" ") ||
            [userProfile?.data?.first_name, userProfile?.data?.last_name]
                .filter(Boolean)
                .join(" ") ||
            "You";

        return {
            rank: rawCurrentUser.rank,
            name: fullName,
            points: rawCurrentUser.prep_points ?? userProfile?.data?.prep_points ?? 0,
            avatarUrl:
                rawCurrentUser.profile_picture ||
                userProfile?.data?.profile_picture ||
                undefined,
            university: rawCurrentUser.university || userProfile?.data?.university,
            state: rawCurrentUser.state || userProfile?.data?.state,
            isCurrentUser: true,
            bestScore: rawCurrentUser.best_score,
            averageScore: rawCurrentUser.average_score,
            totalExams: rawCurrentUser.total_exams,
        };
    }, [leaderboardResponse, myRankResponse, userProfile]);

    const currentStreak =
        streakSummary?.current_streak ?? streakHistory?.current_streak ?? 0;
    const bestStreak =
        streakSummary?.longest_streak ?? streakHistory?.longest_streak ?? 0;
    const totalStudents = leaderboardResponse?.pagination?.total || 0;
    const userRank = currentUserData?.rank ?? myRankResponse?.data?.rank ?? null;
    const userPoints =
        currentUserData?.points ??
        myRankResponse?.data?.prep_points ??
        userProfile?.data?.prep_points ??
        0;
    const totalExamsTaken =
        streakSummary?.total_examinations_created ??
        currentUserData?.totalExams ??
        myRankResponse?.data?.total_exams ??
        0;

    return (
        <div className="w-full flex flex-col gap-6 max-w-[1400px] mx-auto pb-12 animate-fadeIn">
            {/* 4 Top Metric / Stat Cards Linked to Leaderboard, Profile, Streaks & Badges */}
            <PerformanceStats
                rank={userRank}
                totalStudents={totalStudents}
                prepPoints={userPoints}
                totalExams={totalExamsTaken}
                streak={currentStreak}
                bestStreak={bestStreak}
                badges={userBadges}
            />

            {/* Middle 2-Column Section: Advanced Analytics & Subject Performance (Pro Feature) */}
            <div className="relative">
                <div
                    className={`grid grid-cols-1 lg:grid-cols-2 gap-6 items-start ${
                        !isPro ? "blur-[5px] pointer-events-none select-none opacity-75" : ""
                    }`}
                >
                    <PerformanceInsight
                        streakSummary={streakSummary}
                        streakHistory={streakHistory}
                        selectedDays={insightDays}
                        onDaysChange={setInsightDays}
                        isLoading={isStreakHistoryLoading}
                    />
                    <SubjectPerformanceCard
                        performanceData={globalPerformanceData}
                        isLoading={isGlobalPerformanceLoading}
                        selectedExam={activeExam}
                        onExamChange={(exam) => setActiveExam(exam)}
                        userBadges={userBadges}
                        allBadges={allBadges}
                        userPoints={userPoints}
                    />
                </div>

                {!isPro && (
                    <div className="absolute inset-0 z-10 flex items-center justify-center p-4">
                        <div className="bg-white/95 backdrop-blur-md border border-[#DCE6F8] rounded-3xl p-6 max-w-md w-full text-center shadow-xl flex flex-col items-center gap-3">
                            <span className="px-3 py-1 rounded-full bg-primary-50 text-[#1D5CE5] text-[11px] font-bold uppercase tracking-wide">
                                Pro Feature
                            </span>
                            <h3 className="text-lg font-bold text-neutral-900">
                                Unlock Full Performance &amp; Advanced Analytics
                            </h3>
                            <p className="text-xs text-neutral-600 leading-relaxed">
                                Free mode includes Streaks and Badges. Upgrade to Prepfora Pro to access Advanced Analytics, Subject Breakdown, JAMB Score predictions, and AI Reports.
                            </p>
                            <button
                                type="button"
                                onClick={() =>
                                    openPaywall(
                                        "Access to full performance (Leaderboard, Subject Analytics, JAMB Score & AI reports) requires Prepfora Pro."
                                    )
                                }
                                className="mt-1 px-6 py-2.5 rounded-xl bg-[#1D5CE5] hover:bg-[#174CC2] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer shadow-xs"
                            >
                                Upgrade to Pro
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Leaderboard: Top 10 PrepChamps linked to GET /leaderboard (Pro Feature) */}
            <div className="relative">
                <div
                    className={!isPro ? "blur-[5px] pointer-events-none select-none opacity-75" : ""}
                >
                    <LeaderboardSection
                        users={leaderboardUsers}
                        currentUser={currentUserData}
                        isLoading={isLeaderboardLoading}
                        isFetching={isLeaderboardFetching}
                        selectedExam={activeExam}
                        onExamChange={(exam) => setActiveExam(exam)}
                        selectedType={selectedType}
                        onTypeChange={(type) => setSelectedType(type)}
                    />
                </div>

                {!isPro && (
                    <div className="absolute inset-0 z-10 flex items-center justify-center p-4">
                        <div className="bg-white/95 backdrop-blur-md border border-[#DCE6F8] rounded-3xl p-6 max-w-md w-full text-center shadow-xl flex flex-col items-center gap-3">
                            <span className="px-3 py-1 rounded-full bg-primary-50 text-[#1D5CE5] text-[11px] font-bold uppercase tracking-wide">
                                Pro Leaderboard
                            </span>
                            <h3 className="text-lg font-bold text-neutral-900">
                                Compete on the Nationwide Leaderboard
                            </h3>
                            <p className="text-xs text-neutral-600 leading-relaxed">
                                Upgrade to Prepfora Pro to see your nationwide ranking and compete with Top PrepChamps.
                            </p>
                            <button
                                type="button"
                                onClick={() =>
                                    openPaywall(
                                        "Leaderboard access is part of Full Performance on Prepfora Pro."
                                    )
                                }
                                className="mt-1 px-6 py-2.5 rounded-xl bg-[#1D5CE5] hover:bg-[#174CC2] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer shadow-xs"
                            >
                                Upgrade to Pro
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
