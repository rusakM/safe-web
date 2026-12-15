import { describe, it, expect } from "vitest";
import { groupQuestions } from "../../src/helpers/course-navigation";
import { constantsCourse } from "../../src/helpers/constants";
import type { IQuestion } from "../../src/types/course";

describe("course-navigation helper", () => {
    it("returns empty array for undefined or empty questions list", () => {
        expect(groupQuestions(undefined)).toEqual([]);
        expect(groupQuestions([])).toEqual([]);
    });

    it("groups adjacent questions of the same type and keeps FIT_TILES and CONTENT_VIDEO standalone", () => {
        const questions: IQuestion[] = [
            { type: constantsCourse.TYPES_ENUM.CONTENT_TEXT, question: "Intro 1" },
            { type: constantsCourse.TYPES_ENUM.CONTENT_TEXT, question: "Intro 2" },
            { type: constantsCourse.TYPES_ENUM.CONTENT_VIDEO, question: "Video 1" },
            { type: constantsCourse.TYPES_ENUM.FIT_TILES, question: "Tiles 1" },
            { type: constantsCourse.TYPES_ENUM.FIT_TILES, question: "Tiles 2" },
            { type: constantsCourse.TYPES_ENUM.SELECT_CORRECT_ANSWER, question: "Select 1" },
            { type: constantsCourse.TYPES_ENUM.SELECT_CORRECT_ANSWER, question: "Select 2" },
        ];

        const groups = groupQuestions(questions);

        expect(groups).toHaveLength(5);
        expect(groups[0].type).toBe("CONTENT_TEXT");
        expect(groups[0].items).toHaveLength(2);
        expect(groups[0].items[0].questionIndex).toBe(0);
        expect(groups[0].items[1].questionIndex).toBe(1);

        expect(groups[1].type).toBe("CONTENT_VIDEO");
        expect(groups[1].items).toHaveLength(1);
        expect(groups[1].items[0].questionIndex).toBe(2);

        expect(groups[2].type).toBe("FIT_TILES");
        expect(groups[2].items).toHaveLength(1);
        expect(groups[2].items[0].questionIndex).toBe(3);

        expect(groups[3].type).toBe("FIT_TILES");
        expect(groups[3].items).toHaveLength(1);
        expect(groups[3].items[0].questionIndex).toBe(4);

        expect(groups[4].type).toBe("SELECT_CORRECT_ANSWER");
        expect(groups[4].items).toHaveLength(2);
        expect(groups[4].items[0].questionIndex).toBe(5);
        expect(groups[4].items[1].questionIndex).toBe(6);
    });
});
