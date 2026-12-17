const BADGE_IMAGE_MAP: Record<string, string> = {
    profile_complete: "/images/badges/profile_complete.png",
    first_practice: "/images/badges/first_practice.png",
    five_practices: "/images/badges/five_practices.png",
    mock_300_club: "/images/badges/mock_300_club.png",
    ten_day_streak: "/images/badges/ten_day_streak.png",
};

export function getBadgeImage(
    code?: string | null,
    title?: string | null,
    apiImage?: string | null
): string | null {
    if (apiImage && (apiImage.startsWith("http") || apiImage.startsWith("/"))) {
        return apiImage;
    }

    const normalizedCode = (code || "").trim().toLowerCase();
    if (BADGE_IMAGE_MAP[normalizedCode]) {
        return BADGE_IMAGE_MAP[normalizedCode];
    }

    const t = (title || "").toLowerCase();
    if (t.includes("profile") || t.includes("pioneer")) return BADGE_IMAGE_MAP.profile_complete;
    if (t.includes("first")) return BADGE_IMAGE_MAP.first_practice;
    if (t.includes("five") || t.includes("5 ") || t.includes("practice pro")) return BADGE_IMAGE_MAP.five_practices;
    if (t.includes("300") || t.includes("mock")) return BADGE_IMAGE_MAP.mock_300_club;
    if (t.includes("10") || t.includes("streak")) return BADGE_IMAGE_MAP.ten_day_streak;

    return null;
}
