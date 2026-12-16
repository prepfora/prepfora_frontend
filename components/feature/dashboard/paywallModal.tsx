"use client";

import React, { useEffect, useMemo, useState } from "react";
import { openPaystackPopup } from "@/config/paystack";
import { showError, showSuccess } from "@/config/toast";
import usePayments from "@/hooks/usePayments";
import useUser from "@/hooks/useUser";
import { IPaymentPlan, PlanDuration } from "@/types/payment";

interface PaywallModalProps {
    isOpen: boolean;
    onClose: () => void;
    reason?: string;
    onUpgradeSuccess?: () => void;
}

const isFreePlan = (plan: IPaymentPlan) =>
    plan.name.trim().toLowerCase() === "free";

const getPlanAmountNaira = (plan: IPaymentPlan): number => {
    if (typeof plan.amount === "number" && plan.amount > 0) return plan.amount;
    if (typeof plan.price === "number" && plan.price > 0) return plan.price;
    return isFreePlan(plan) ? 0 : 3000;
};

const DEFAULT_PRO_BENEFITS = [
    "Unlimited practice questions",
    "Mock exams",
    "Access to self timer",
    "Access to full performance (Streak, Leaderboard, Badges, JAMB Score, etc.)",
    "Advanced analytics",
    "Priority support",
    "AI analysis and report",
];

export default function PaywallModal({
    isOpen,
    onClose,
    reason,
    onUpgradeSuccess,
}: PaywallModalProps) {
    const [selectedDuration, setSelectedDuration] = useState<PlanDuration>("yearly");
    const [isProcessingPayment, setIsProcessingPayment] = useState(false);

    const { useGetProfile } = useUser();
    const { data: userProfileResponse } = useGetProfile();
    const user = userProfileResponse?.data;

    const { useGetPaymentPlans, createPayment, verifyPayment } = usePayments();

    const { data: plansResponse, isLoading: isPlansLoading } = useGetPaymentPlans(
        {
            duration: selectedDuration,
            is_active: true,
            page: 1,
            limit: 20,
        },
        { enable: isOpen }
    );

    // Fallback fetch without duration filter if selected duration has no plans
    const { data: allPlansResponse } = useGetPaymentPlans(
        {
            is_active: true,
            page: 1,
            limit: 20,
        },
        { enable: isOpen }
    );

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !isProcessingPayment) onClose();
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, isProcessingPayment, onClose]);

    const proPlan = useMemo(() => {
        const durationPlans = plansResponse?.data || [];
        const match = durationPlans.find((p) => !isFreePlan(p));
        if (match) return match;

        const allPlans = allPlansResponse?.data || [];
        return allPlans.find((p) => !isFreePlan(p)) || null;
    }, [plansResponse, allPlansResponse]);

    if (!isOpen) return null;

    const displayAmount = proPlan ? getPlanAmountNaira(proPlan) : 3000;
    const displayBenefits =
        proPlan?.benefits && proPlan.benefits.length > 0
            ? proPlan.benefits
            : DEFAULT_PRO_BENEFITS;

    const handleUpgrade = async () => {
        if (!proPlan) {
            showError("No active Pro payment plan is currently available.");
            return;
        }

        const email = user?.email;
        if (!email) {
            showError("Please sign in to upgrade your plan.");
            return;
        }

        try {
            setIsProcessingPayment(true);

            // 1. Create pending payment via POST /payments
            const created = await createPayment.mutateAsync({
                payment_plan_id: proPlan.id,
            });

            const paymentId = created?.data?.id;
            if (!paymentId) {
                throw new Error("Could not initialize payment record.");
            }

            // 2. Open Paystack Inline Popup
            await openPaystackPopup({
                email,
                amountInNaira: displayAmount,
                reference: `prepfora_${paymentId}_${Date.now()}`,
                firstName: user?.first_name || undefined,
                lastName: user?.last_name || undefined,
                metadata: {
                    payment_id: paymentId,
                    payment_plan_id: proPlan.id,
                    plan_name: proPlan.name,
                    duration: proPlan.duration,
                },
                onSuccess: async () => {
                    try {
                        // 3. Verify payment via POST /payments/{id}/verify
                        await verifyPayment.mutateAsync(paymentId);
                        showSuccess("Welcome to Prepfora Pro! All features are now unlocked.");
                        onUpgradeSuccess?.();
                        onClose();
                    } catch {
                        showError(
                            "Payment received, but verification failed. Please refresh or try verifying again."
                        );
                    } finally {
                        setIsProcessingPayment(false);
                    }
                },
                onCancel: () => {
                    setIsProcessingPayment(false);
                },
                onError: (err) => {
                    showError(err.message);
                    setIsProcessingPayment(false);
                },
            });
        } catch (error: any) {
            if (error?.message && !error?.isAxiosError) {
                showError(error.message);
            }
            setIsProcessingPayment(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fadeIn"
            onClick={() => !isProcessingPayment && onClose()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="paywall-modal-title"
        >
            <div
                className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-neutral-100 overflow-hidden flex flex-col max-h-[90vh]"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Top Hero Header */}
                <div className="bg-[#1D5CE5] text-white px-6 py-6 relative">
                    <button
                        type="button"
                        disabled={isProcessingPayment}
                        onClick={onClose}
                        aria-label="Close upgrade modal"
                        className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors cursor-pointer disabled:opacity-50"
                    >
                        ✕
                    </button>

                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-[11px] font-bold tracking-wide uppercase">
                        Prepfora Pro
                    </span>

                    <h2
                        id="paywall-modal-title"
                        className="text-xl sm:text-2xl font-extrabold mt-2.5 leading-tight"
                    >
                        Upgrade to Unlock Full Access
                    </h2>

                    {reason && (
                        <p className="text-xs sm:text-sm text-white/90 mt-1.5 leading-relaxed">
                            {reason}
                        </p>
                    )}
                </div>

                {/* Body */}
                <div className="p-6 overflow-y-auto flex flex-col gap-5">
                    {/* Billing Duration Toggle */}
                    <div className="flex items-center justify-center">
                        <div className="inline-flex p-1 rounded-xl bg-neutral-100 border border-neutral-200/70">
                            {(["yearly", "monthly"] as PlanDuration[]).map((duration) => {
                                const active = selectedDuration === duration;
                                return (
                                    <button
                                        key={duration}
                                        type="button"
                                        onClick={() => setSelectedDuration(duration)}
                                        className={`px-4 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                                            active
                                                ? "bg-white text-[#1D5CE5] shadow-2xs"
                                                : "text-neutral-600 hover:text-neutral-900"
                                        }`}
                                    >
                                        {duration}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Price & Plan Summary */}
                    {isPlansLoading ? (
                        <div className="h-44 rounded-2xl bg-neutral-100 animate-pulse" />
                    ) : (
                        <div className="rounded-2xl border border-[#DCE6F8] bg-[#F6F9FE] p-5 flex flex-col gap-4">
                            <div className="flex items-baseline justify-between gap-2">
                                <div>
                                    <h3 className="text-base font-bold text-neutral-900">
                                        {proPlan?.name || "Premium"} Plan
                                    </h3>
                                    <p className="text-xs text-neutral-500">
                                        {proPlan?.description || "Unlock your full potential"}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <span className="text-2xl font-extrabold text-[#1D5CE5]">
                                        ₦{displayAmount.toLocaleString()}
                                    </span>
                                    <span className="text-xs text-neutral-500">
                                        /{proPlan?.duration === "monthly" ? "month" : "year"}
                                    </span>
                                </div>
                            </div>

                            <ul className="flex flex-col gap-2.5">
                                {displayBenefits.map((benefit, idx) => (
                                    <li key={idx} className="flex items-start gap-2.5 text-xs text-neutral-700">
                                        <svg
                                            width="16"
                                            height="16"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            className="shrink-0 mt-0.5 text-[#10B981]"
                                        >
                                            <circle
                                                cx="12"
                                                cy="12"
                                                r="9.5"
                                                stroke="currentColor"
                                                strokeWidth="1.8"
                                            />
                                            <path
                                                d="M8.5 12.3L10.9 14.7L15.8 9.8"
                                                stroke="currentColor"
                                                strokeWidth="1.8"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                        </svg>
                                        <span className="leading-snug">{benefit}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* CTA Buttons */}
                    <div className="flex flex-col gap-2.5">
                        <button
                            type="button"
                            disabled={isProcessingPayment || isPlansLoading || !proPlan}
                            onClick={handleUpgrade}
                            className="w-full h-12 rounded-xl bg-[#1D5CE5] hover:bg-[#174CC2] text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-sm"
                        >
                            {isProcessingPayment
                                ? verifyPayment.isPending
                                    ? "Verifying Payment..."
                                    : "Opening Paystack..."
                                : `Pay ₦${displayAmount.toLocaleString()} with Paystack`}
                        </button>
                        <button
                            type="button"
                            disabled={isProcessingPayment}
                            onClick={onClose}
                            className="w-full h-10 rounded-xl text-xs font-semibold text-neutral-500 hover:text-neutral-800 hover:bg-neutral-50 transition-colors cursor-pointer"
                        >
                            Maybe Later
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
