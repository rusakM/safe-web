import { describe, it, expect } from "vitest";
import { resolveCourseMediaUrl } from "../../src/helpers/course-media";
import { constantsCourse } from "../../src/helpers/constants";

describe("course-media helper", () => {
    it("returns empty string if media is null or undefined", () => {
        expect(resolveCourseMediaUrl(null)).toBe("");
        expect(resolveCourseMediaUrl(undefined)).toBe("");
    });

    it("returns raw url if it starts with /cdn/assets/courses/", () => {
        const media = {
            type: constantsCourse.QUESTION_MEDIA_TYPES_ENUM.PHOTO,
            url: "/cdn/assets/courses/2/cyberbullying_forms_1.jpg",
            name: "cyberbullying_forms_1.jpg",
        };
        expect(resolveCourseMediaUrl(media)).toBe("/cdn/assets/courses/2/cyberbullying_forms_1.jpg");
    });

    it("resolves asset URL starting with https://safe-web.example.com/assets/ to cdn assets path", () => {
        const media = {
            type: constantsCourse.QUESTION_MEDIA_TYPES_ENUM.PHOTO,
            url: "https://safe-web.example.com/assets/cyberbullying_forms_1.jpg",
            name: "cyberbullying_forms_1.jpg",
        };
        expect(resolveCourseMediaUrl(media, 2)).toBe("/cdn/assets/courses/2/cyberbullying_forms_1.jpg");
        expect(resolveCourseMediaUrl(media, 5)).toBe("/cdn/assets/courses/5/cyberbullying_forms_1.jpg");
    });

    it("resolves raw filename to cdn assets path with default course 2 or custom course", () => {
        const media = {
            type: constantsCourse.QUESTION_MEDIA_TYPES_ENUM.PHOTO,
            url: "cyberbullying_forms_1.jpg",
            name: "cyberbullying_forms_1.jpg",
        };
        expect(resolveCourseMediaUrl(media)).toBe("/cdn/assets/courses/2/cyberbullying_forms_1.jpg");
        expect(resolveCourseMediaUrl(media, 3)).toBe("/cdn/assets/courses/3/cyberbullying_forms_1.jpg");
    });

    it("returns raw url or data if not matching mock prefixes", () => {
        expect(
            resolveCourseMediaUrl({
                type: constantsCourse.QUESTION_MEDIA_TYPES_ENUM.PHOTO,
                url: "https://cdn.example.com/custom.png",
            })
        ).toBe("https://cdn.example.com/custom.png");

        expect(
            resolveCourseMediaUrl({
                type: constantsCourse.QUESTION_MEDIA_TYPES_ENUM.PHOTO,
                data: "data:image/png;base64,abc123",
            })
        ).toBe("data:image/png;base64,abc123");
    });
});
