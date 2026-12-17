"use client";

import React, { useEffect } from "react";

interface ComingSoonModalProps {
    isOpen: boolean;
    onClose: () => void;
    examName?: string;
}

export default function ComingSoonModal({
    isOpen,
    onClose,
    examName = "This Exam",
}: ComingSoonModalProps) {
    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4 animate-fadeIn"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-labelledby="coming-soon-title"
        >
            <div
                className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-neutral-100 overflow-hidden flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Top Accent Header */}
                <div className="bg-gradient-to-br from-[#1D5CE5] to-[#2563EB] px-6 py-7 text-white relative flex flex-col items-center text-center">
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close modal"
                        className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors cursor-pointer"
                    >
                        ✕
                    </button>

                    <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-xs flex items-center justify-center mb-3 shadow-inner">
                        <svg
                            width="28"
                            height="28"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <circle cx="12" cy="12" r="10" />
                            <polyline points="12 6 12 12 16 14" />
                        </svg>
                    </div>

                    <span className="px-3 py-1 rounded-full bg-white/20 text-[11px] font-bold uppercase tracking-wider">
                        Coming Soon
                    </span>

                    <h2
                        id="coming-soon-title"
                        className="text-xl sm:text-2xl font-extrabold mt-2.5"
                    >
                        {examName} is on the way!
                    </h2>
                </div>

                {/* Body */}
                <div className="p-6 flex flex-col items-center text-center gap-4">
                    <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                        We&apos;re currently curating past questions, timed simulations, and AI performance insights for{" "}
                        <span className="font-semibold text-neutral-900">{examName}</span>. In the meantime, you can continue practicing with{" "}
                        <span className="font-semibold text-[#1D5CE5]">JAMB</span>.
                    </p>

                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full h-11 rounded-xl bg-[#1D5CE5] hover:bg-[#174CC2] text-white font-semibold text-sm transition-colors cursor-pointer shadow-xs"
                    >
                        Continue with JAMB
                    </button>
                </div>
            </div>
        </div>
    );
}
