import { Pagination } from "./pagination";

export interface IStreakSummaryResponse {
    user_id: string;
    current_streak: number;
    longest_streak: number;
    current_pass_streak: number;
    longest_pass_streak: number;
    total_active_days: number;
    is_active_today: boolean;
    last_activity_date?: string | null;
    total_examinations_created: number;
    total_completed: number;
    total_passed: number;
    total_failed: number;
    pass_rate: number;
}

export interface IDailyStreakItem {
    date: string;
    examinations_created: number;
    examinations_completed: number;
    examinations_passed: number;
    examinations_failed: number;
    has_activity: boolean;
}

export interface IStreakHistoryResponse {
    user_id: string;
    days: number;
    start_date: string;
    end_date: string;
    current_streak: number;
    longest_streak: number;
    total_examinations_created: number;
    total_passed: number;
    history: IDailyStreakItem[];
}

export interface IStreakSummaryReturn {
    success: boolean;
    message: string;
    data?: IStreakSummaryResponse | null;
    pagination?: Pagination | null;
}

export interface IStreakHistoryReturn {
    success: boolean;
    message: string;
    data?: IStreakHistoryResponse | null;
    pagination?: Pagination | null;
}
