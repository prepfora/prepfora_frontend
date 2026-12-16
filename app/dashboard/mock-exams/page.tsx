

"use client";

import React, { useState, useMemo } from "react";
import {
    CurriculumCard,
    ExamHistoryTable,
    StartMockExamModal,
    MockExamAnalysisView,
    MOCK_CURRICULUMS,
    MOCK_ANALYSIS_DATA,
    ExamCurriculum,
    ExamHistoryItem,
    ExamAnalysisData,
} from "@/components/feature";
import useExam from "@/hooks/exam/useExam";
import useUser from "@/hooks/useUser";
import useSubscription from "@/hooks/useSubscription";
import { usePaywall } from "@/components/feature/dashboard/paywallContext";
import { IExaminationReturn } from "@/types/exam";

export default function MockExamsPage() {
    const [selectedCurriculum, setSelectedCurriculum] =
        useState<ExamCurriculum | null>(null);
    const [activeAnalysis, setActiveAnalysis] =
        useState<ExamAnalysisData | null>(null);

    const MOCK_PAGE_LIMIT = 5;
    const [page, setPage] = useState<number>(1);

    const { useGetUserExaminations } = useExam();
    const { useGetProfile } = useUser();
    const { isPro } = useSubscription();
    const { openPaywall } = usePaywall();
    const { data: userProfile } = useGetProfile();

    const userId =
        userProfile?.data?.id ||
        (typeof window !== "undefined" ? localStorage.getItem("prepforauserid") : null) ||
        undefined;

    // Fetch user examinations strictly of type "mock" with pagination
    const {
        data: mockExamsResponse,
        isLoading: isMockExamsLoading,
        isFetching: isMockExamsFetching,
    } = useGetUserExaminations(
        {
            user_id: userId,
            type: "mock",
            page: page,
            limit: MOCK_PAGE_LIMIT,
        },
        {
            name: ["user_mock_examinations"],
            pagination: true,
        }
    );

    const apiPagination =
        mockExamsResponse?.pagination ||
        (mockExamsResponse as any)?.data?.pagination;

    const rawList: IExaminationReturn[] = useMemo(() => {
        const raw = mockExamsResponse?.data;
        if (Array.isArray(raw)) return raw;
        if (Array.isArray((raw as any)?.items)) return (raw as any).items;
        if (Array.isArray((raw as any)?.data)) return (raw as any).data;
        return [];
    }, [mockExamsResponse]);

    const totalItems = useMemo(() => {
        if (typeof apiPagination?.total === "number") {
            return apiPagination.total;
        }
        return rawList.length;
    }, [apiPagination, rawList]);

    const totalPages = Math.max(1, Math.ceil(totalItems / MOCK_PAGE_LIMIT));

    const historyItems: ExamHistoryItem[] = useMemo(() => {
        if (rawList.length > 0) {
            return rawList.map((item) => {
                const examTypeStr = (item.exam_type || "jamb").toLowerCase();
                const examCode = examTypeStr.includes("waec")
                    ? "waec"
                    : examTypeStr.includes("neco")
                    ? "neco"
                    : examTypeStr.includes("post")
                    ? "post_utme"
                    : "jamb";

                const dateStr = item.created_at
                    ? new Date(item.created_at).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                      })
                    : "Recent";

                const score = item.total_score ?? 0;
                const total = item.total_question || 400;
                const pct = total > 0 ? (score / total) * 100 : 0;

                const primarySubject = item.subjects?.[0]
                    ? `${item.subjects[0].charAt(0).toUpperCase()}${item.subjects[0].slice(1)}`
                    : "";

                const titlePrefix = (item.exam_type || "UTME").toUpperCase();
                const examTitle = primarySubject
                    ? `${titlePrefix} Mock (${primarySubject})`
                    : `${titlePrefix} Full Mock Exam`;

                return {
                    id: item.id,
                    examTitle,
                    date: dateStr,
                    score: `${score}/${total}`,
                    scoreColor: pct >= 50 ? ("green" as const) : ("red" as const),
                    examCode: examCode as any,
                    rawExam: item,
                };
            });
        }

        return [];
    }, [rawList]);

    const handleStartExam = (curriculum: ExamCurriculum) => {
        if (!isPro) {
            openPaywall(
                "Mock Exams are available on Prepfora Pro. Upgrade now to unlock full timed mock exam simulations!"
            );
            return;
        }
        setSelectedCurriculum(curriculum);
    };

    const handleViewAnalysis = (item: ExamHistoryItem) => {
        const baseAnalysis =
            MOCK_ANALYSIS_DATA[item.examCode] || MOCK_ANALYSIS_DATA["jamb"];

        const analysisData: ExamAnalysisData = item.rawExam
            ? {
                  ...baseAnalysis,
                  examTitle: item.examTitle,
                  totalScore: item.rawExam.total_score ?? baseAnalysis.totalScore,
                  maxScore: item.rawExam.total_question ?? baseAnalysis.maxScore,
              }
            : baseAnalysis;

        setActiveAnalysis(analysisData);
    };

    // If an analysis view is active (Screenshots 4 & 5)
    if (activeAnalysis) {
        return (
            <MockExamAnalysisView
                analysis={activeAnalysis}
                onBack={() => setActiveAnalysis(null)}
            />
        );
    }

    // Main Mock Exams View (Screenshot 1)
    return (
        <div className="w-full flex flex-col gap-6 max-w-[1400px] mx-auto pb-12 animate-fadeIn">
            {!isPro && (
                <div className="w-full bg-[#1D5CE5] text-white rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
                    <div className="flex flex-col gap-1">
                        <span className="text-xs font-bold uppercase tracking-wider text-white/80">
                            Pro Feature
                        </span>
                        <h3 className="text-base sm:text-lg font-bold">
                            Unlock Full Mock Exams with Prepfora Pro
                        </h3>
                        <p className="text-xs text-white/90">
                            Simulate real JAMB, WAEC, NECO &amp; Post-UTME exams with self-timers, leaderboard rankings, and AI reports.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() =>
                            openPaywall(
                                "Mock Exams are available on Prepfora Pro. Upgrade now to unlock full timed mock exam simulations!"
                            )
                        }
                        className="px-5 py-2.5 rounded-xl bg-white text-[#1D5CE5] font-bold text-xs sm:text-sm hover:bg-blue-50 transition-colors cursor-pointer shrink-0"
                    >
                        Upgrade to Pro
                    </button>
                </div>
            )}

            {/* Active Exam Curriculums Section */}
            <section className="w-full flex flex-col gap-4">
                <h2 className="text-xl font-bold text-neutral-900">
                    Active Exam Curriculums
                </h2>

                {/* Grid: 3 columns on large screens */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {MOCK_CURRICULUMS.map((curriculum) => (
                        <CurriculumCard
                            key={curriculum.id}
                            curriculum={curriculum}
                            onStartExam={handleStartExam}
                        />
                    ))}
                </div>
            </section>

            {/* Recent Exam History Table with API Data & Pagination */}
            <ExamHistoryTable
                items={historyItems}
                onViewAnalysis={handleViewAnalysis}
                isLoading={isMockExamsLoading}
                isFetching={isMockExamsFetching}
                pagination={{
                    currentPage: page,
                    totalPages,
                    totalItems,
                    perPage: MOCK_PAGE_LIMIT,
                    onPageChange: (newPage) => setPage(newPage),
                }}
            />

            {/* Start Exam Modal (Screenshots 2 & 3) */}
            <StartMockExamModal
                isOpen={Boolean(selectedCurriculum)}
                onClose={() => setSelectedCurriculum(null)}
                curriculum={selectedCurriculum}
            />
        </div>
    );
}
