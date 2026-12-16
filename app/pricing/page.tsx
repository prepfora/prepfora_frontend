"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { Footer } from "@/components/common";
import { LandingLayout } from "@/components/layouts";
import { openPaystackPopup } from "@/config/paystack";
import { showError, showSuccess } from "@/config/toast";
import usePayments from "@/hooks/usePayments";
import useUser from "@/hooks/useUser";
import {
    IPaymentPlan,
    IPaymentResponse,
    IVerifyPaymentResponse,
    PlanDuration,
} from "@/types/payment";

const fadeUp = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 },
};

const stagger = {
    hidden: {},
    show: {
        transition: { staggerChildren: 0.1, delayChildren: 0.05 },
    },
};

const cardVariant = {
    hidden: { opacity: 0, y: 28, scale: 0.97 },
    show: { opacity: 1, y: 0, scale: 1 },
};

const isFreePlan = (plan: IPaymentPlan) =>
    plan.name.trim().toLowerCase() === "free";

const getPlanPrice = (plan: IPaymentPlan): number => {
    if (typeof plan.amount === "number" && plan.amount > 0) return plan.amount;
    if (typeof plan.price === "number" && plan.price > 0) return plan.price;
    return isFreePlan(plan) ? 0 : 3000;
};

function CheckCircleIcon({ light = false }: { light?: boolean }) {
    return (
        <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            className="shrink-0 mt-0.5"
        >
            <circle
                cx="12"
                cy="12"
                r="9.5"
                stroke={light ? "#FFFFFF" : "#1F2937"}
                strokeWidth="1.5"
            />
            <path
                d="M8.5 12.3L10.9 14.7L15.8 9.8"
                stroke={light ? "#FFFFFF" : "#1F2937"}
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

export default function PricingPage() {
    const router = useRouter();
    const [selectedDuration, setSelectedDuration] = useState<PlanDuration>("yearly");
    const [activePlanId, setActivePlanId] = useState<string | null>(null);
    const [paymentModalData, setPaymentModalData] = useState<{
        payment: IPaymentResponse | IVerifyPaymentResponse;
        plan: IPaymentPlan;
    } | null>(null);

    const { useGetProfile } = useUser();
    const { data: userProfile } = useGetProfile();
    const isAuthenticated = Boolean(
        userProfile?.data?.id ||
            (typeof window !== "undefined" && localStorage.getItem("prepforauserid"))
    );

    const {
        useGetPaymentPlans,
        useGetMyPayments,
        createPayment,
        verifyPayment,
    } = usePayments();

    // GET /payment-plans?is_active=true&duration=<yearly|monthly>
    const {
        data: plansResponse,
        isLoading: isPlansLoading,
    } = useGetPaymentPlans({
        duration: selectedDuration,
        is_active: true,
        page: 1,
        limit: 20,
    });

    // GET /payments/me (when authenticated)
    const { data: myPaymentsResponse } = useGetMyPayments(
        { page: 1, limit: 20 },
        { enable: isAuthenticated }
    );

    const myPayments = useMemo(
        () => myPaymentsResponse?.data || [],
        [myPaymentsResponse]
    );

    // Order plans so Free is on the left and Premium/paid plans on the right
    const plans = useMemo(() => {
        const list = plansResponse?.data || [];
        return [...list].sort((a, b) => {
            const aFree = isFreePlan(a) ? 0 : 1;
            const bFree = isFreePlan(b) ? 0 : 1;
            return aFree - bFree;
        });
    }, [plansResponse]);

    const handleSelectPlan = async (plan: IPaymentPlan) => {
        if (isFreePlan(plan)) {
            router.push(isAuthenticated ? "/dashboard/home" : "/auth/signup");
            return;
        }

        if (!isAuthenticated) {
            router.push("/auth/login");
            return;
        }

        const userEmail = userProfile?.data?.email;
        if (!userEmail) {
            showError("Please sign in to complete your payment.");
            router.push("/auth/login");
            return;
        }

        const launchPaystack = async (paymentRecord: IPaymentResponse) => {
            const amount = getPlanPrice(plan);
            await openPaystackPopup({
                email: userEmail,
                amountInNaira: amount,
                reference: `prepfora_${paymentRecord.id}_${Date.now()}`,
                firstName: userProfile?.data?.first_name || undefined,
                lastName: userProfile?.data?.last_name || undefined,
                metadata: {
                    payment_id: paymentRecord.id,
                    payment_plan_id: plan.id,
                    plan_name: plan.name,
                    duration: plan.duration,
                },
                onSuccess: async () => {
                    try {
                        const verified = await verifyPayment.mutateAsync(paymentRecord.id);
                        showSuccess("Payment verified! Welcome to Prepfora Pro.");
                        if (verified?.data) {
                            setPaymentModalData({ payment: verified.data, plan });
                        }
                    } catch {
                        setPaymentModalData({ payment: paymentRecord, plan });
                    } finally {
                        setActivePlanId(null);
                    }
                },
                onCancel: () => {
                    setActivePlanId(null);
                },
                onError: (err) => {
                    showError(err.message);
                    setActivePlanId(null);
                },
            });
        };

        // Reuse pending payment if user already created one for this plan
        const existingPending = myPayments.find(
            (p) => p.payment_plan_id === plan.id && p.status === "pending"
        );
        if (existingPending) {
            try {
                setActivePlanId(plan.id);
                await launchPaystack(existingPending);
            } catch {
                setActivePlanId(null);
            }
            return;
        }

        try {
            setActivePlanId(plan.id);
            const res = await createPayment.mutateAsync({
                payment_plan_id: plan.id,
            });
            if (res?.data) {
                await launchPaystack(res.data);
            } else {
                setActivePlanId(null);
            }
        } catch {
            setActivePlanId(null);
        }
    };

    const handleVerifyPayment = async () => {
        if (!paymentModalData?.payment?.id) return;
        const res = await verifyPayment.mutateAsync(paymentModalData.payment.id);
        if (res?.data) {
            setPaymentModalData({
                payment: res.data,
                plan: paymentModalData.plan,
            });
        }
    };

    return (
        <section className="flex flex-col items-center justify-center min-h-screen">
            <section className="w-full flex-1 relative z-20 bg-[#EEF3FB] flex flex-col">
                <LandingLayout>
                    <motion.div
                        className="flex flex-col gap-10 py-12 lg:py-20 text-center items-center"
                        initial="hidden"
                        animate="show"
                        variants={stagger}
                    >
                        {/* Hero Heading */}
                        <div className="flex flex-col items-center gap-3.5 max-w-[780px] mx-auto px-4">
                            <motion.h1
                                variants={fadeUp}
                                transition={{ duration: 0.5, ease: "easeOut" }}
                                className="text-4xl sm:text-5xl lg:text-[56px] font-extrabold text-[#0B0F19] tracking-tight leading-[1.12]"
                            >
                                Quality exam practice
                                <br className="hidden sm:inline" /> that fits your budget
                            </motion.h1>
                            <motion.p
                                variants={fadeUp}
                                transition={{ duration: 0.5, ease: "easeOut" }}
                                className="text-sm sm:text-base text-neutral-600 max-w-[440px] leading-relaxed"
                            >
                                Prepfora helps you practice smarter, track your progress and
                                get exam-ready without breaking the bank.
                            </motion.p>
                        </div>

                        {/* Yearly / Monthly Tabs */}
                        <motion.div
                            className="flex items-center justify-center gap-6 relative"
                            variants={fadeUp}
                            transition={{ duration: 0.5, ease: "easeOut" }}
                        >
                            {(["yearly", "monthly"] as PlanDuration[]).map((duration) => {
                                const isActive = selectedDuration === duration;
                                const label = duration === "yearly" ? "Yearly" : "Monthly";
                                return (
                                    <button
                                        key={duration}
                                        type="button"
                                        onClick={() => setSelectedDuration(duration)}
                                        className={`relative px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                                            isActive
                                                ? "text-[#1D5CE5]"
                                                : "text-neutral-600 hover:text-neutral-900"
                                        }`}
                                    >
                                        {label}
                                        {isActive && (
                                            <motion.div
                                                layoutId="pricing-tab-underline"
                                                className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#1D5CE5] rounded-full"
                                                transition={{
                                                    type: "spring",
                                                    stiffness: 380,
                                                    damping: 30,
                                                }}
                                            />
                                        )}
                                    </button>
                                );
                            })}
                        </motion.div>

                        {/* Plans Grid */}
                        <div className="w-full flex justify-center px-2">
                            {isPlansLoading ? (
                                <div className="w-full max-w-[800px] grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse">
                                    <div className="h-[420px] rounded-2xl bg-white/80 border border-neutral-200" />
                                    <div className="h-[480px] rounded-2xl bg-[#1D5CE5]/20" />
                                </div>
                            ) : plans.length === 0 ? (
                                <div className="w-full max-w-md bg-white rounded-2xl p-10 shadow-xs border border-neutral-100 flex flex-col items-center gap-3 text-center">
                                    <p className="text-base font-bold text-neutral-900">
                                        No {selectedDuration} plans available yet
                                    </p>
                                    <p className="text-xs text-neutral-500">
                                        Try switching to{" "}
                                        {selectedDuration === "monthly" ? "Yearly" : "Monthly"}{" "}
                                        plans to see available options.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSelectedDuration(
                                                selectedDuration === "monthly"
                                                    ? "yearly"
                                                    : "monthly"
                                            )
                                        }
                                        className="mt-1 px-5 py-2 rounded-xl bg-[#1D5CE5] text-white text-xs font-semibold hover:bg-[#174CC2] transition-colors cursor-pointer"
                                    >
                                        View{" "}
                                        {selectedDuration === "monthly" ? "Yearly" : "Monthly"}{" "}
                                        Plans
                                    </button>
                                </div>
                            ) : (
                                <AnimatePresence mode="wait">
                                    <motion.div
                                        key={selectedDuration}
                                        initial="hidden"
                                        animate="show"
                                        exit="hidden"
                                        variants={stagger}
                                        className="w-full max-w-[820px] flex flex-col md:flex-row items-center md:items-start justify-center gap-6"
                                    >
                                        {plans.map((plan) => {
                                            const free = isFreePlan(plan);
                                            const price = getPlanPrice(plan);
                                            const isVerified = myPayments.some(
                                                (p) =>
                                                    p.payment_plan_id === plan.id &&
                                                    p.status === "verified"
                                            );
                                            const isPending = myPayments.some(
                                                (p) =>
                                                    p.payment_plan_id === plan.id &&
                                                    p.status === "pending"
                                            );
                                            const isSubmitting =
                                                activePlanId === plan.id &&
                                                createPayment.isPending;

                                            return (
                                                <motion.div
                                                    key={plan.id}
                                                    variants={cardVariant}
                                                    transition={{ duration: 0.4, ease: "easeOut" }}
                                                    whileHover={{
                                                        y: -4,
                                                        transition: { duration: 0.2 },
                                                    }}
                                                    className={`w-full max-w-[380px] rounded-2xl p-8 flex flex-col text-left transition-shadow ${
                                                        free
                                                            ? "bg-white text-neutral-900 shadow-sm border border-neutral-100"
                                                            : "bg-[#1D5CE5] text-white shadow-lg shadow-[#1D5CE5]/20"
                                                    }`}
                                                >
                                                    {/* Plan Title & Subtitle */}
                                                    <div className="flex items-center justify-between gap-2">
                                                        <h2
                                                            className={`text-xl font-bold ${
                                                                free
                                                                    ? "text-neutral-900"
                                                                    : "text-white"
                                                            }`}
                                                        >
                                                            {plan.name}
                                                        </h2>
                                                        {isVerified && !free && (
                                                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/20 text-white">
                                                                Active
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p
                                                        className={`text-xs mt-1 ${
                                                            free
                                                                ? "text-neutral-500"
                                                                : "text-white/85"
                                                        }`}
                                                    >
                                                        {plan.description}
                                                    </p>

                                                    {/* Price */}
                                                    <div className="mt-4 mb-5 flex items-baseline gap-1">
                                                        <span
                                                            className={`text-4xl font-extrabold tracking-tight ${
                                                                free
                                                                    ? "text-[#0B0F19]"
                                                                    : "text-white"
                                                            }`}
                                                        >
                                                            #{price}
                                                        </span>
                                                        <span
                                                            className={`text-xs font-medium ${
                                                                free
                                                                    ? "text-neutral-500"
                                                                    : "text-white/85"
                                                            }`}
                                                        >
                                                            /month
                                                        </span>
                                                    </div>

                                                    {/* Extra label for Premium */}
                                                    {!free && (
                                                        <p className="text-xs font-semibold text-white mb-3">
                                                            Everything in Free plus:
                                                        </p>
                                                    )}

                                                    {/* Benefits Checklist */}
                                                    <ul className="flex flex-col gap-3 mb-7">
                                                        {plan.benefits.map((benefit, idx) => (
                                                            <li
                                                                key={`${plan.id}-benefit-${idx}`}
                                                                className="flex items-start gap-2.5"
                                                            >
                                                                <CheckCircleIcon light={!free} />
                                                                <span
                                                                    className={`text-xs leading-relaxed ${
                                                                        free
                                                                            ? "text-neutral-700"
                                                                            : "text-white/95"
                                                                    }`}
                                                                >
                                                                    {benefit}
                                                                </span>
                                                            </li>
                                                        ))}
                                                    </ul>

                                                    {/* CTA Button */}
                                                    <button
                                                        type="button"
                                                        disabled={isSubmitting || (isVerified && !free)}
                                                        onClick={() => handleSelectPlan(plan)}
                                                        className={`w-full h-11 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                                                            free
                                                                ? "bg-white border border-[#1D5CE5]/60 text-[#1D5CE5] hover:bg-blue-50"
                                                                : "bg-white text-[#1D5CE5] hover:bg-blue-50 shadow-xs"
                                                        }`}
                                                    >
                                                        {isSubmitting
                                                            ? "Processing..."
                                                            : free
                                                            ? "Start for Free"
                                                            : isVerified
                                                            ? "Current Plan"
                                                            : isPending
                                                            ? "Complete / Verify Payment"
                                                            : `Choose ${plan.name}`}
                                                    </button>
                                                </motion.div>
                                            );
                                        })}
                                    </motion.div>
                                </AnimatePresence>
                            )}
                        </div>
                    </motion.div>
                </LandingLayout>
            </section>

            {/* Payment Confirmation / Verification Modal */}
            {paymentModalData && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4 animate-fadeIn"
                    onClick={() => setPaymentModalData(null)}
                    role="dialog"
                    aria-modal="true"
                >
                    <div
                        className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-neutral-100 flex flex-col gap-5"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h3 className="text-lg font-bold text-neutral-900">
                                    {paymentModalData.payment.status === "verified"
                                        ? "Subscription Activated"
                                        : "Confirm Your Payment"}
                                </h3>
                                <p className="text-xs text-neutral-500 mt-0.5">
                                    {paymentModalData.plan.name} Plan (
                                    {paymentModalData.plan.duration})
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPaymentModalData(null)}
                                aria-label="Close modal"
                                className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="bg-[#F6F9FE] border border-[#E2EAF4] rounded-2xl p-4 flex flex-col gap-2.5 text-xs">
                            <div className="flex items-center justify-between">
                                <span className="text-neutral-500">Plan</span>
                                <span className="font-bold text-neutral-900">
                                    {paymentModalData.plan.name}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-neutral-500">Billing Cycle</span>
                                <span className="font-semibold text-neutral-800 capitalize">
                                    {paymentModalData.plan.duration}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-neutral-500">Status</span>
                                <span
                                    className={`px-2.5 py-0.5 rounded-full font-bold capitalize ${
                                        paymentModalData.payment.status === "verified"
                                            ? "bg-emerald-100 text-emerald-700"
                                            : paymentModalData.payment.status === "failed"
                                            ? "bg-red-100 text-red-700"
                                            : "bg-amber-100 text-amber-700"
                                    }`}
                                >
                                    {paymentModalData.payment.status}
                                </span>
                            </div>
                            {"plan_expiry_date" in paymentModalData.payment &&
                                paymentModalData.payment.plan_expiry_date && (
                                    <div className="flex items-center justify-between">
                                        <span className="text-neutral-500">Expires On</span>
                                        <span className="font-semibold text-neutral-800">
                                            {new Date(
                                                paymentModalData.payment.plan_expiry_date
                                            ).toLocaleDateString("en-US", {
                                                month: "long",
                                                day: "numeric",
                                                year: "numeric",
                                            })}
                                        </span>
                                    </div>
                                )}
                        </div>

                        <div className="flex items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setPaymentModalData(null)}
                                className="px-4 py-2.5 rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 cursor-pointer"
                            >
                                Close
                            </button>

                            {paymentModalData.payment.status === "verified" ? (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setPaymentModalData(null);
                                        router.push("/dashboard/home");
                                    }}
                                    className="px-5 py-2.5 rounded-xl bg-[#1D5CE5] text-white text-xs font-semibold hover:bg-[#174CC2] cursor-pointer"
                                >
                                    Go to Dashboard
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    disabled={verifyPayment.isPending}
                                    onClick={handleVerifyPayment}
                                    className="px-5 py-2.5 rounded-xl bg-[#1D5CE5] text-white text-xs font-semibold hover:bg-[#174CC2] disabled:opacity-60 cursor-pointer"
                                >
                                    {verifyPayment.isPending
                                        ? "Verifying..."
                                        : "Verify Payment"}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <Footer />
        </section>
    );
}
