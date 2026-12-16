"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { ApiErrorResponse } from "@/config/getErrorMessage";
import { handleApiError } from "@/config/handleApiError";
import httpService from "@/config/httpService";
import { showSuccess } from "@/config/toast";
import { URLS } from "@/config/urls";
import { useFetchDataNoCache, useUnsecureFetchDataNoCache } from "./useFetchData";
import {
    ICreatePaymentPayload,
    IPaymentPlansListReturn,
    IPaymentSingleReturn,
    IPaymentsListReturn,
    IVerifyPaymentReturn,
    PaymentStatus,
    PlanDuration,
} from "@/types/payment";

export interface UsePaymentPlansParams {
    page?: number;
    limit?: number;
    duration?: PlanDuration;
    is_active?: boolean;
}

export interface UseMyPaymentsParams {
    page?: number;
    limit?: number;
    status?: PaymentStatus;
    payment_plan_id?: string;
    duration?: PlanDuration;
}

const usePayments = () => {
    const queryClient = useQueryClient();

    const useGetPaymentPlans = (
        params?: UsePaymentPlansParams,
        options?: {
            name?: string[];
            enable?: boolean;
        }
    ) => {
        const cleanParams: Record<string, unknown> = {
            page: params?.page ?? 1,
            limit: params?.limit ?? 20,
            is_active: params?.is_active ?? true,
        };
        if (params?.duration) {
            cleanParams.duration = params.duration;
        }

        return useUnsecureFetchDataNoCache<IPaymentPlansListReturn>({
            endpoint: URLS.PAYMENT_PLANS,
            name: options?.name ?? ["payment_plans", JSON.stringify(cleanParams)],
            params: cleanParams,
            enable: options?.enable ?? true,
        });
    };

    const useGetMyPayments = (
        params?: UseMyPaymentsParams,
        options?: {
            name?: string[];
            enable?: boolean;
        }
    ) => {
        const cleanParams: Record<string, unknown> = {
            page: params?.page ?? 1,
            limit: params?.limit ?? 20,
        };
        if (params?.status) cleanParams.status = params.status;
        if (params?.payment_plan_id) cleanParams.payment_plan_id = params.payment_plan_id;
        if (params?.duration) cleanParams.duration = params.duration;

        return useFetchDataNoCache<IPaymentsListReturn>({
            endpoint: URLS.PAYMENTS_ME,
            name: options?.name ?? ["my_payments", JSON.stringify(cleanParams)],
            params: cleanParams,
            enable: options?.enable ?? true,
        });
    };

    const createPayment = useMutation({
        mutationFn: async (payload: ICreatePaymentPayload) => {
            const response = await httpService.post<IPaymentSingleReturn>(
                URLS.PAYMENTS,
                payload
            );
            return response.data;
        },
        onError: (error: AxiosError<ApiErrorResponse>) => handleApiError(error),
        onSuccess: (data) => {
            showSuccess(data?.message || "Payment initiated successfully");
            queryClient.invalidateQueries({ queryKey: ["my_payments"] });
        },
    });

    const verifyPayment = useMutation({
        mutationFn: async (paymentId: string) => {
            const response = await httpService.post<IVerifyPaymentReturn>(
                `${URLS.PAYMENTS}/${paymentId}/verify`
            );
            return response.data;
        },
        onError: (error: AxiosError<ApiErrorResponse>) => handleApiError(error),
        onSuccess: (data) => {
            showSuccess(data?.message || "Payment verified successfully");
            queryClient.invalidateQueries({ queryKey: ["my_payments"] });
            queryClient.invalidateQueries({ queryKey: [URLS.USER_PROFILE] });
        },
    });

    return {
        useGetPaymentPlans,
        useGetMyPayments,
        createPayment,
        verifyPayment,
    };
};

export default usePayments;
