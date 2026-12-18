

export interface IExam {
    name: string,
    displayName: string,
    code: string,
    category: string,
    aliases: string[],
    questionCount: number,
    features: {
        hasPassages: boolean,
        hasEquations: boolean,
        hasDiagrams: boolean
    },
    examTypes: string[],
    yearRange: {
        min: number,
        max: number
    }
}

export interface IDataExam {
    subjects: IExam[];
}

export interface IQuestionOption {
    a?: string | null;
    b?: string | null;
    c?: string | null;
    d?: string | null;
    e?: string | null;
    [key: string]: string | null | undefined;
}

export interface IQuestionItem {
    id: number | string;
    question: string;
    option?: IQuestionOption | null;
    section?: string;
    image?: string;
    answer?: string;
    solution?: string;
    examtype?: string;
    examyear?: string;
    hasPassage?: number | boolean | null;
    category?: string;
}

export interface IQuestionMultipleResponse {
    subject?: string | null;
    status?: number | null;
    data: IQuestionItem[];
}

export interface ICreateExaminationPayload {
    user_id: string;
    type: "practice" | "mock" | string;
    subjects: string[];
    total_question?: number | null;
    total_score?: number | null;
    time?: string | null;
    total_questions_answered?: number;
    total_questions_failed?: number;
    questions_ids?: number[] | null;
    correct_questions?: string[] | null;
    failed_questions?: string[] | null;
    exam_year: string;
    exam_type: "waec" | "utme" | "neco" | "post-utme" | string;
}

export interface IUpdateExaminationPayload {
    type?: "practice" | "mock" | string | null;
    subjects?: string[] | null;
    total_question?: number | null;
    total_score?: number | null;
    time?: string | null;
    total_questions_answered?: number | null;
    total_questions_failed?: number | null;
    questions_ids?: number[] | null;
    correct_questions?: string[] | null;
    failed_questions?: string[] | null;
    exam_year?: string | null;
    exam_type?: "waec" | "utme" | "neco" | "post-utme" | string | null;
}

export interface ISubjectScoreBreakdown {
    subject: string;
    score: number;
    total: number;
    percentage: number;
}

export interface IBadgeResponse {
    id: string;
    name: string;
    description: string;
    icon?: string | null;
}

export interface IEndExaminationResponse {
    examination: IExaminationReturn;
    score: number;
    is_jamb: boolean;
    subject_breakdown?: ISubjectScoreBreakdown[] | null;
    newly_earned_badges?: IBadgeResponse[];
}

export interface IExaminationReturn {
    id: string;
    user_id: string;
    type: string;
    subjects: string[];
    total_question?: number | null;
    total_score?: number | null;
    time?: string | null;
    total_questions_answered: number;
    total_questions_failed: number;
    questions_ids?: number[] | null;
    correct_questions?: string[] | null;
    failed_questions?: string[] | null;
    exam_year: string;
    exam_type: string;
    created_at?: string;
    updated_at?: string;
    isDeleted?: boolean;
}

export interface IExaminationTopicGap {
    id?: string;
    subject?: string | null;
    topic: string;
    missed_questions?: string | number;
    error_reason?: string;
}

export interface IExaminationSubjectAnalytics {
    subject: string;
    display_name: string;
    canonical_subject: string;
    total_questions: number;
    answered: number;
    correct: number;
    failed: number;
    unanswered: number;
    missed: number;
    accuracy_percentage: number;
    score_percentage: number;
    jamb_score?: number | null;
    time_spent: string;
    time_spent_seconds: number;
    topic_gaps?: IExaminationTopicGap[];
}

export interface IExaminationAnalyticsResponse {
    examination_id: string;
    user_id: string;
    title: string;
    exam_type: string;
    exam_year: string;
    type: string;
    is_completed: boolean;
    completed_at?: string | null;
    created_at?: string | null;
    score: number;
    max_score: number;
    total_questions: number;
    total_answered: number;
    total_correct: number;
    total_failed: number;
    total_unanswered: number;
    overall_accuracy_percentage: number;
    overall_score_percentage: number;
    score_summary: string;
    time_spent: string;
    time_spent_seconds: number;
    ai_strategy_advice: string;
    subjects?: IExaminationSubjectAnalytics[];
    topic_gaps?: IExaminationTopicGap[];
}

export interface IExaminationAnalyticsReturn {
    success: boolean;
    message: string;
    data?: IExaminationAnalyticsResponse | null;
}
