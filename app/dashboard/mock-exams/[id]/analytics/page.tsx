"use client";

import React, { useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import {
    MockExamAnalysisView,
    ExamAnalysisData,
    ExamCurriculumCode,
} from "@/components/feature";
import useExam from "@/hooks/exam/useExam";
import useUser from "@/hooks/useUser";

export default function MockExamAnalyticsPage() {
    const params = useParams<{ id: string }>();
    const router = useRouter();
    const examinationId = params?.id;

    const { useGetProfile } = useUser();
    const { data: userProfile } = useGetProfile();
    const userId =
        userProfile?.data?.id ||
        (typeof window !== "undefined" ? localStorage.getItem("prepforauserid") : null) ||
        undefined;

    const { useGetExaminationAnalytics } = useExam();
    const {
        data: analyticsResponse,
        isLoading,
        isError,
    } = useGetExaminationAnalytics(examinationId, {
        user_id: userId,
    });

    const analysisData: ExamAnalysisData | null = useMemo(() => {
        const raw = analyticsResponse?.data;
        if (!raw) return null;

        const examTypeLower = (raw.exam_type || "jamb").toLowerCase();
        const examCode: ExamCurriculumCode = examTypeLower.includes("waec")
            ? "waec"
            : examTypeLower.includes("neco")
            ? "neco"
            : examTypeLower.includes("post")
            ? "post_utme"
            : "jamb";

        const sections = (raw.subjects || []).map((subj) => {
            const isJamb = examCode === "jamb";
            const score =
                isJamb && typeof subj.jamb_score === "number"
                    ? Math.round(subj.jamb_score)
                    : subj.correct;
            const maxScore = isJamb ? 100 : subj.total_questions;

            return {
                title: subj.display_name || subj.subject,
                score,
                maxScore,
                percentile: `${Math.round(subj.accuracy_percentage ?? 0)}% accuracy`,
                timeSpent: subj.time_spent || "00:00",
            };
        });

        const topicGaps = (raw.topic_gaps || []).map((gap, idx) => ({
            id: gap.id || `${gap.topic}-${idx}`,
            subject: gap.subject || undefined,
            topic: gap.topic,
            missedQuestions:
                gap.missed_questions !== undefined
                    ? `${gap.missed_questions} missed`
                    : "Review recommended",
            errorReason:
                gap.error_reason || "Needs additional practice on core concepts.",
        }));

        return {
            examCode,
            examTitle: raw.title || `${raw.exam_type?.toUpperCase() || "Mock"} Exam`,
            totalScore: Math.round(raw.score ?? 0),
            maxScore: Math.round(raw.max_score ?? (examCode === "jamb" ? 400 : 100)),
            percentileMessage:
                raw.score_summary ||
                `You got ${raw.total_correct} out of ${raw.total_questions} questions correct.`,
            aiAdvice:
                raw.ai_strategy_advice ||
                "Keep practicing consistently and focus on your weaker topics.",
            sections,
            topicGaps,
        };
    }, [analyticsResponse]);

    if (isLoading) {
        return (
            <div className="w-full max-w-[1400px] mx-auto pb-12 flex flex-col gap-6 animate-pulse">
                <div className="h-8 w-48 bg-neutral-200 rounded-xl" />
                <div className="flex flex-col lg:flex-row gap-6">
                    <div className="w-full lg:w-[360px] h-[420px] bg-white rounded-3xl border border-neutral-100" />
                    <div className="flex-1 h-[420px] bg-white rounded-3xl border border-neutral-100" />
                </div>
            </div>
        );
    }

    if (isError || !analysisData) {
        return (
            <div className="w-full max-w-[1400px] mx-auto py-16 flex flex-col items-center justify-center text-center gap-3">
                <h2 className="text-lg font-bold text-neutral-900">
                    Unable to load examination analytics
                </h2>
                <p className="text-xs sm:text-sm text-neutral-500 max-w-md">
                    We couldn&apos;t retrieve analytics for this examination. Please try again or return to Mock Exams.
                </p>
                <button
                    type="button"
                    onClick={() => router.push("/dashboard/mock-exams")}
                    className="mt-2 px-5 py-2.5 rounded-xl bg-[#1D5CE5] text-white text-xs sm:text-sm font-semibold hover:bg-[#174CC2] transition-colors cursor-pointer"
                >
                    Back to Mock Exams
                </button>
            </div>
        );
    }

    return (
        <MockExamAnalysisView
            analysis={analysisData}
            onBack={() => router.push("/dashboard/mock-exams")}
        />
    );
}
