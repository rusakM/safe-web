import { takeLatest, put, all, call } from "redux-saga/effects";
import type { PayloadAction } from "@reduxjs/toolkit";
import { createAction } from "@reduxjs/toolkit";
import { CourseActionTypes } from "./course.types";
import { constantsUrls } from "../../helpers/constants";
import * as Api from "../../api/index";
import {
    fetchCoursesListFailure,
    fetchCoursesListSuccess,
    fetchCourseFailure,
    fetchCourseSuccess,
    fetchCourseStatsFailure,
    fetchCourseStatsSuccess,
    fetchPlayerCourseFailure,
    fetchPlayerCourseSuccess,
    sendAnswerFailure,
    sendAnswerSuccess,
    fetchCourseStatsStart,
} from "./course.actions";
import type { ICourse, IPlayerCourse, ICourseStats, ISendAnswerPayload, ICourseListItem } from "../../types/course";

const fetchCoursesListStart = createAction(CourseActionTypes.FETCH_COURSES_LIST_START);
const fetchCourseStartAction = createAction<string>(CourseActionTypes.FETCH_COURSE_START);
const fetchCourseStatsStartAction = createAction(CourseActionTypes.FETCH_COURSE_STATS_START);
const fetchPlayerCourseStartAction = createAction<string>(CourseActionTypes.FETCH_PLAYER_COURSE_START);
const sendAnswerStartAction = createAction<ISendAnswerPayload>(CourseActionTypes.SEND_ANSWER_START);

const extractErrorMessage = (error: unknown): string => {
    if (error instanceof Error) {
        return error.message;
    }
    if (typeof error === "string") {
        return error;
    }
    if (error && typeof error === "object" && "message" in error) {
        return String((error as { message: unknown }).message);
    }
    return "Unknown error";
};

export function* fetchCoursesList() {
    try {
        const coursesList: ICourseListItem[] = yield call(Api.getData, constantsUrls.Course.getAll);
        yield put(fetchCoursesListSuccess(coursesList));
    } catch (error) {
        yield put(fetchCoursesListFailure(extractErrorMessage(error)));
    }
}

export function* fetchCourse({ payload }: PayloadAction<string>) {
    try {
        const course: ICourse = yield call(Api.getData, constantsUrls.Course.get(payload));
        yield put(fetchCourseSuccess(course));
    } catch (error) {
        yield put(fetchCourseFailure(extractErrorMessage(error)));
    }
}

export function* fetchCourseStats() {
    try {
        const stats: ICourseStats[] = yield call(Api.getData, constantsUrls.Course.getPlayerStats);
        yield put(fetchCourseStatsSuccess(stats));
    } catch (error) {
        yield put(fetchCourseStatsFailure(extractErrorMessage(error)));
    }
}

export function* fetchPlayerCourse({ payload }: PayloadAction<string>) {
    try {
        const playerCourse: IPlayerCourse = yield call(Api.getData, constantsUrls.Course.getPlayerCourse(payload));
        yield put(fetchPlayerCourseSuccess(playerCourse));
    } catch (error) {
        yield put(fetchPlayerCourseFailure(extractErrorMessage(error)));
    }
}

export function* sendAnswer({ payload }: PayloadAction<ISendAnswerPayload>) {
    try {
        const { courseId, ...body } = payload;
        const result: IPlayerCourse = yield call(
            Api.sendData,
            constantsUrls.Course.sendAnswer(courseId),
            body,
            "POST"
        );
        yield put(sendAnswerSuccess(result));
        if (result?.isFinished) {
            yield put(fetchCourseStatsStart());
        }
    } catch (error) {
        yield put(sendAnswerFailure(extractErrorMessage(error)));
    }
}

export function* onFetchCoursesListStart(): Generator {
    yield takeLatest(fetchCoursesListStart.type, fetchCoursesList);
}

export function* onFetchCourseStart(): Generator {
    yield takeLatest(fetchCourseStartAction.type, fetchCourse);
}

export function* onFetchCourseStatsStart(): Generator {
    yield takeLatest(fetchCourseStatsStartAction.type, fetchCourseStats);
}

export function* onFetchPlayerCourseStart(): Generator {
    yield takeLatest(fetchPlayerCourseStartAction.type, fetchPlayerCourse);
}

export function* onSendAnswerStart(): Generator {
    yield takeLatest(sendAnswerStartAction.type, sendAnswer);
}

export function* courseSagas() {
    yield all([
        call(onFetchCoursesListStart),
        call(onFetchCourseStart),
        call(onFetchCourseStatsStart),
        call(onFetchPlayerCourseStart),
        call(onSendAnswerStart),
    ]);
}
