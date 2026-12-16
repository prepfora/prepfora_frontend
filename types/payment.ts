import { Pagination } from "./pagination";

export type PlanDuration = "monthly" | "yearly";
export type PaymentStatus = "pending" | "verified" | "failed";

export interface IPaymentPlan {
    id: string;
    name: string;
    description: string;
    benefits: string[];
    duration: PlanDuration;
    is_active: boolean;
    price?: number | null;
    amount?: number | null;
    created_at?: string | null;
    updated_at?: string | null;
}

export interface IPaymentPlansListReturn {
    success: boolean;
    message: string;
    data?: IPaymentPlan[] | null;
    pagination?: Pagination | null;
}

export interface IPaymentPlanSingleReturn {
    success: boolean;
    message: string;
    data?: IPaymentPlan | null;
    pagination?: Pagination | null;
}

export interface ICreatePaymentPayload {
    payment_plan_id: string;
}

export interface IPaymentResponse {
    id: string;
    user_id: string;
    payment_plan_id: string;
    status: PaymentStatus;
    payment_plan?: IPaymentPlan | null;
    created_at?: string | null;
    updated_at?: string | null;
}

export interface IVerifyPaymentResponse extends IPaymentResponse {
    plan_expiry_date?: string | null;
}

export interface IPaymentSingleReturn {
    success: boolean;
    message: string;
    data?: IPaymentResponse | null;
    pagination?: Pagination | null;
}

export interface IPaymentsListReturn {
    success: boolean;
    message: string;
    data?: IPaymentResponse[] | null;
    pagination?: Pagination | null;
}

export interface IVerifyPaymentReturn {
    success: boolean;
    message: string;
    data?: IVerifyPaymentResponse | null;
    pagination?: Pagination | null;
}
