import { describe, it, expect } from "vitest";
import { call, put } from "redux-saga/effects";
import { courseSagas, sendAnswer } from "../../../src/redux/course/course.sagas";
import { sendAnswerSuccess, fetchCourseStatsStart } from "../../../src/redux/course/course.actions";
import * as Api from "../../../src/api/index";
import { constantsUrls } from "../../../src/helpers/constants";
import type { ISendAnswerPayload, IPlayerCourse } from "../../../src/types/course";

describe("Course Sagas", () => {
    it("courseSagas should register all watchers with all([...])", () => {
        const generator = courseSagas();
        const effect = generator.next().value;
        expect(effect).toBeDefined();
        expect(typeof effect).toBe("object");
    });

    it("sendAnswer saga should put sendAnswerSuccess and fetchCourseStatsStart when isFinished is true", () => {
        const payload: ISendAnswerPayload = {
            courseId: "c1",
            moduleId: 0,
            questionId: 1,
            response: "A",
            playerCourseId: "pc1",
        };

        const result: IPlayerCourse = {
            _id: "pc1",
            courseId: "c1",
            isFinished: true,
        };

        const gen = sendAnswer({ type: "SEND_ANSWER_START", payload });

        // 1. call Api.sendData
        const { courseId: _courseId, ...body } = payload;
        expect(gen.next().value).toEqual(
            call(Api.sendData, constantsUrls.Course.sendAnswer("c1"), body, "POST")
        );

        // 2. put sendAnswerSuccess
        expect(gen.next(result).value).toEqual(put(sendAnswerSuccess(result)));

        // 3. put fetchCourseStatsStart
        expect(gen.next().value).toEqual(put(fetchCourseStatsStart()));

        expect(gen.next().done).toBe(true);
    });

    it("sendAnswer saga should not put fetchCourseStatsStart when isFinished is false", () => {
        const payload: ISendAnswerPayload = {
            courseId: "c1",
            moduleId: 0,
            questionId: 1,
            response: "A",
        };

        const result: IPlayerCourse = {
            _id: "pc1",
            courseId: "c1",
            isFinished: false,
        };

        const gen = sendAnswer({ type: "SEND_ANSWER_START", payload });
        gen.next(); // call api
        expect(gen.next(result).value).toEqual(put(sendAnswerSuccess(result)));
        expect(gen.next().done).toBe(true);
    });
});
