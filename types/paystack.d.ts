declare module "@paystack/inline-js" {
    export interface PaystackTransactionConfig {
        key: string;
        email: string;
        amount: number;
        currency?: string;
        reference?: string;
        firstName?: string;
        lastName?: string;
        metadata?: Record<string, unknown>;
        onSuccess?: (transaction: { reference?: string; status?: string; [key: string]: unknown }) => void;
        onCancel?: () => void;
        onLoad?: (response: unknown) => void;
        onError?: (error: unknown) => void;
    }

    export default class PaystackPop {
        newTransaction(options: PaystackTransactionConfig): void;
        resumeTransaction(accessCode: string, callbacks?: Pick<PaystackTransactionConfig, "onSuccess" | "onCancel" | "onLoad" | "onError">): void;
    }
}
