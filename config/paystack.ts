"use client";

export interface PaystackTransactionOptions {
    email: string;
    amountInNaira: number;
    reference?: string;
    firstName?: string;
    lastName?: string;
    metadata?: Record<string, unknown>;
    onSuccess: (transaction: { reference: string; status?: string }) => void;
    onCancel?: () => void;
    onError?: (error: Error) => void;
}

export async function openPaystackPopup({
    email,
    amountInNaira,
    reference,
    firstName,
    lastName,
    metadata,
    onSuccess,
    onCancel,
    onError,
}: PaystackTransactionOptions) {
    const publicKey = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;

    if (!publicKey || publicKey.includes("replace_with_your")) {
        const err = new Error(
            "Paystack public key is not configured. Please set NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY in your .env file."
        );
        onError?.(err);
        throw err;
    }

    const amountInKobo = Math.max(100, Math.round(amountInNaira * 100));

    try {
        const PaystackModule = await import("@paystack/inline-js");
        const PaystackPop = PaystackModule.default;
        const paystack = new PaystackPop();

        paystack.newTransaction({
            key: publicKey,
            email,
            amount: amountInKobo,
            currency: "NGN",
            ...(reference ? { reference } : {}),
            ...(firstName ? { firstName } : {}),
            ...(lastName ? { lastName } : {}),
            ...(metadata ? { metadata } : {}),
            onSuccess: (transaction: any) => {
                onSuccess({
                    reference: transaction?.reference || reference || "",
                    status: transaction?.status,
                });
            },
            onCancel: () => {
                onCancel?.();
            },
        });
    } catch (error) {
        const err =
            error instanceof Error
                ? error
                : new Error("Failed to launch Paystack payment popup");
        onError?.(err);
        throw err;
    }
}
