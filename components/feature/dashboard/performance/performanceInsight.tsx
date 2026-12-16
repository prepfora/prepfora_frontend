"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { IntensityLevel } from "./performanceTypes";
import { IStreakHistoryResponse, IStreakSummaryResponse } from "@/types/streak";

type BlockLevel = IntensityLevel | "none";

interface TimelineCell {
    dateLabel: string;
    count: number;
    passed: number;
    level: BlockLevel;
}

const RANGE_OPTIONS: { label: string; days: number }[] = [
    { label: "Last 14 days", days: 14 },
    { label: "Last 28 days", days: 28 },
    { label: "Last 42 days", days: 42 },
];

interface PerformanceInsightProps {
    streakSummary?: IStreakSummaryResponse | null;
    streakHistory?: IStreakHistoryResponse | null;
    selectedDays?: number;
    onDaysChange?: (days: number) => void;
    isLoading?: boolean;
}

export default function PerformanceInsight({
    streakSummary = null,
    streakHistory = null,
    selectedDays = 14,
    onDaysChange,
    isLoading = false,
}: PerformanceInsightProps) {
    const [internalDays, setInternalDays] = useState<number>(selectedDays);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const activeDays = onDaysChange ? selectedDays : internalDays;
    const selectedRangeLabel =
        RANGE_OPTIONS.find((opt) => opt.days === activeDays)?.label ||
        `Last ${activeDays} days`;

    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(e.target as Node)
            ) {
                setIsDropdownOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Build heatmap rows from GET /streaks/me/history
    const timelineRows = useMemo<TimelineCell[][]>(() => {
        const historyItems = streakHistory?.history || [];

        let cells: TimelineCell[] = [];

        if (historyItems.length > 0) {
            // Take the most recent `activeDays` items in chronological order
            const sorted = [...historyItems]
                .sort((a, b) => a.date.localeCompare(b.date))
                .slice(-activeDays);

            cells = sorted.map((item) => {
                const count = item.examinations_created ?? 0;
                const passed = item.examinations_passed ?? 0;
                let level: BlockLevel = "none";
                if (count >= 3) level = "high";
                else if (count === 2) level = "mid";
                else if (count >= 1 || item.has_activity) level = "low";

                // Parse YYYY-MM-DD safely without timezone drift
                const parts = item.date.split("-").map(Number);
                const dt =
                    parts.length === 3
                        ? new Date(parts[0], parts[1] - 1, parts[2])
                        : new Date(item.date);
                const dateLabel = !isNaN(dt.getTime())
                    ? dt.toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                      })
                    : item.date;

                return {
                    dateLabel,
                    count,
                    passed,
                    level,
                };
            });
        } else {
            // Render empty grid for the selected number of days while empty
            const now = new Date();
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            for (let i = activeDays - 1; i >= 0; i--) {
                const day = new Date(today);
                day.setDate(today.getDate() - i);
                cells.push({
                    dateLabel: day.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                    }),
                    count: 0,
                    passed: 0,
                    level: "none",
                });
            }
        }

        const rows: TimelineCell[][] = [];
        for (let i = 0; i < cells.length; i += 7) {
            rows.push(cells.slice(i, i + 7));
        }
        return rows;
    }, [streakHistory, activeDays]);

    // Derive Current Pace from streakHistory (last 7 days vs prior 7 days) & streakSummary
    const paceInsight = useMemo(() => {
        const historyItems = streakHistory?.history || [];
        const sorted = [...historyItems].sort((a, b) =>
            a.date.localeCompare(b.date)
        );

        const last7 = sorted.slice(-7);
        const prev7 = sorted.slice(-14, -7);

        const thisWeek = last7.reduce(
            (sum, d) => sum + (d.examinations_created ?? 0),
            0
        );
        const lastWeek = prev7.reduce(
            (sum, d) => sum + (d.examinations_created ?? 0),
            0
        );
        const totalCreated =
            streakSummary?.total_examinations_created ??
            streakHistory?.total_examinations_created ??
            0;
        const passRate = streakSummary?.pass_rate ?? 0;

        if (totalCreated === 0) {
            return {
                heading: "Getting Started",
                body: "Take your first practice or mock exam to start tracking your study pace.",
            };
        }

        if (thisWeek > lastWeek) {
            const pct =
                lastWeek > 0
                    ? Math.round(((thisWeek - lastWeek) / lastWeek) * 100)
                    : 100;
            return {
                heading: "Gaining Momentum",
                body:
                    lastWeek > 0
                        ? `You completed ${thisWeek} exam${thisWeek > 1 ? "s" : ""} this week — ${pct}% more than last week.${passRate > 0 ? ` Pass rate: ${Math.round(passRate)}%.` : ""}`
                        : `You completed ${thisWeek} exam${thisWeek > 1 ? "s" : ""} this week. Keep up this great start!`,
            };
        }

        if (thisWeek === lastWeek && thisWeek > 0) {
            return {
                heading: "Steady Pace",
                body: `You completed ${thisWeek} exam${thisWeek > 1 ? "s" : ""} this week, matching last week's pace.${passRate > 0 ? ` Pass rate: ${Math.round(passRate)}%.` : ""}`,
            };
        }

        return {
            heading: "Time to Practice",
            body:
                lastWeek > 0
                    ? `You completed ${thisWeek} exam${thisWeek === 1 ? "" : "s"} this week vs ${lastWeek} last week. Try a quick session!`
                    : `You have ${totalCreated} total exam${totalCreated > 1 ? "s" : ""} created. Practice today to build momentum!`,
        };
    }, [streakHistory, streakSummary]);

    // Derive Daily Habit from GET /streaks/me
    const habitInsight = useMemo(() => {
        const currentStreak =
            streakSummary?.current_streak ?? streakHistory?.current_streak ?? 0;
        const longestStreak =
            streakSummary?.longest_streak ?? streakHistory?.longest_streak ?? 0;
        const isActiveToday = streakSummary?.is_active_today ?? false;

        if (currentStreak >= 3) {
            return {
                heading: "Consistent",
                body: `${currentStreak}-day practice streak${
                    longestStreak > currentStreak
                        ? ` (Best: ${longestStreak} days)`
                        : isActiveToday
                        ? " · Active today!"
                        : ""
                }`,
            };
        }
        if (currentStreak > 0) {
            return {
                heading: "Building Habit",
                body: `${currentStreak}-day practice streak${
                    longestStreak > currentStreak
                        ? ` · Personal best: ${longestStreak} days`
                        : isActiveToday
                        ? " · Active today!"
                        : ""
                }`,
            };
        }
        return {
            heading: "Start a Streak",
            body:
                longestStreak > 0
                    ? `Personal best: ${longestStreak} day${longestStreak > 1 ? "s" : ""}. Practice today to restart!`
                    : "Practice daily to build your study streak",
        };
    }, [streakSummary, streakHistory]);

    const getIntensityColor = (level: BlockLevel) => {
        if (level === "none") return "bg-[#F1F5F9]";
        if (level === "low") return "bg-[#C7D9FA]";
        if (level === "mid") return "bg-[#4F82F1]";
        return "bg-[#0B2564]";
    };

    return (
        <div className="w-full bg-white border border-[#E2EAF4] rounded-3xl p-6 shadow-xs flex flex-col justify-between gap-5">
            {/* Header */}
            <div className="flex items-center justify-between">
                <h3 className="text-lg sm:text-xl font-bold text-neutral-900">
                    Performance Insight
                </h3>

                {/* Time Range Dropdown */}
                <div className="relative" ref={dropdownRef}>
                    <button
                        type="button"
                        onClick={() => setIsDropdownOpen((prev) => !prev)}
                        className="h-9 px-3.5 bg-white border border-neutral-300 rounded-xl text-xs font-semibold text-neutral-700 hover:border-neutral-400 flex items-center gap-2 cursor-pointer shadow-xs"
                    >
                        <span>{selectedRangeLabel}</span>
                        <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            className={`transition-transform duration-200 ${
                                isDropdownOpen ? "rotate-180" : ""
                            }`}
                        >
                            <polyline points="6 9 12 15 18 9" />
                        </svg>
                    </button>

                    {isDropdownOpen && (
                        <div className="absolute right-0 mt-1.5 w-36 bg-white border border-neutral-200 rounded-xl shadow-lg py-1 z-20">
                            {RANGE_OPTIONS.map((option) => (
                                <button
                                    key={option.days}
                                    type="button"
                                    onClick={() => {
                                        if (onDaysChange) {
                                            onDaysChange(option.days);
                                        } else {
                                            setInternalDays(option.days);
                                        }
                                        setIsDropdownOpen(false);
                                    }}
                                    className={`w-full text-left px-3.5 py-1.5 text-xs transition-colors cursor-pointer ${
                                        activeDays === option.days
                                            ? "bg-primary-50 text-primary-300 font-bold"
                                            : "text-neutral-700 hover:bg-neutral-50"
                                    }`}
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Insight Pills Side by Side */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Current Pace Pill */}
                <div className="bg-[#EDF3FD] rounded-2xl p-4 flex flex-col justify-between">
                    <div>
                        <span className="text-xs font-semibold text-primary-300">
                            Current Pace
                        </span>
                        <h4 className="text-sm font-bold text-neutral-900 mt-1">
                            {paceInsight.heading}
                        </h4>
                        <p className="text-xs text-neutral-600 leading-relaxed mt-1">
                            {paceInsight.body}
                        </p>
                    </div>
                </div>

                {/* Daily Habit Pill */}
                <div className="bg-[#E8FAF3] rounded-2xl p-4 flex flex-col justify-between">
                    <div>
                        <span className="text-xs font-semibold text-[#059669]">
                            Daily Habit
                        </span>
                        <h4 className="text-sm font-bold text-neutral-900 mt-1">
                            {habitInsight.heading}
                        </h4>
                        <p className="text-xs text-neutral-600 leading-relaxed mt-1">
                            {habitInsight.body}
                        </p>
                    </div>
                </div>
            </div>

            {/* Practice Intensity Timeline */}
            <div className="flex flex-col gap-2.5 pt-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-xs font-bold text-neutral-900">
                        Practice Intensity timeline
                    </span>

                    {/* Legend */}
                    <div className="flex items-center gap-3 text-[11px] text-neutral-500 font-medium">
                        <div className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded bg-[#C7D9FA] inline-block" />
                            <span>Low Intensity</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded bg-[#4F82F1] inline-block" />
                            <span>Mid Intensity</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded bg-[#0B2564] inline-block" />
                            <span>High Intensity</span>
                        </div>
                    </div>
                </div>

                {/* Heatmap Blocks (7 columns per row) */}
                <div
                    className={`flex flex-col gap-2 my-1 ${
                        isLoading ? "animate-pulse opacity-60" : ""
                    }`}
                >
                    {timelineRows.map((row, rIdx) => (
                        <div key={rIdx} className="grid grid-cols-7 gap-2.5">
                            {row.map((cell, cIdx) => (
                                <div
                                    key={cIdx}
                                    title={`${cell.dateLabel}: ${cell.count} exam${
                                        cell.count === 1 ? "" : "s"
                                    }${
                                        cell.passed > 0
                                            ? ` (${cell.passed} passed)`
                                            : ""
                                    }`}
                                    className={`h-9 rounded-xl transition-transform hover:scale-105 ${getIntensityColor(
                                        cell.level
                                    )}`}
                                />
                            ))}
                        </div>
                    ))}
                </div>

                {/* Footer Labels */}
                <div className="flex items-center justify-between text-[11px] text-neutral-400 pt-1">
                    <span>Darker blocks represent higher practice volume.</span>
                    <span>Each block represents each day</span>
                </div>
            </div>
        </div>
    );
}
