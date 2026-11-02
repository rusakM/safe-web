import type { IQuestionMedia } from "../types/course";
import { Course } from "./constants/urls";

/**
 * Resolves media asset URL for course content, handling remote mocks and demo links.
 *
 * @param media Question media object
 * @param courseNumber Optional course number (defaults to 2)
 * @returns Resolved resource URL or base64 data string
 */
export const resolveCourseMediaUrl = (
    media?: IQuestionMedia | null,
    courseNumber: number | string = 2
): string => {
    if (!media) {
        return "";
    }

    const rawUrl = (media.url || "").trim();

    if (rawUrl.startsWith("/cdn/assets/courses/")) {
        return rawUrl;
    }

    if (rawUrl.startsWith("https://safe-web.example.com/assets/")) {
        const filename = rawUrl.replace("https://safe-web.example.com/assets/", "");
        return Course.cdnAssets(courseNumber, filename);
    }

    if (
        rawUrl !== "" &&
        !rawUrl.startsWith("/") &&
        !rawUrl.startsWith("http://") &&
        !rawUrl.startsWith("https://") &&
        !rawUrl.startsWith("data:")
    ) {
        return Course.cdnAssets(courseNumber, rawUrl);
    }

    return rawUrl || media.data || "";
};
