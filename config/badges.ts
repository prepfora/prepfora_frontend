export function getBadgeImage(
    _code?: string | null,
    _title?: string | null,
    apiImage?: string | null
): string | null {
    if (apiImage && (apiImage.startsWith("http") || apiImage.startsWith("/"))) {
        return apiImage;
    }

    return null;
}
