import { dbConnector } from '../core';

import * as model from '../models/PlayerCourse';
import { IQuestion } from '../models/Course';
import { Logger } from './logger.service';
export import Model = model;
import { courseService } from '.';
import { ConstantsCourse } from '../core/constants';
import * as ErrorsAdapter from '../core/errorAdapter';

const logger = new Logger('/services/playerCourse.service');

class dbConnectorPlayerCourse extends dbConnector<Model.IDBPlayerCourse, Model.IPlayerCourse, Model.TIndexes> {
    constructor() {
        super(Model.PlayerCourse);
    }
}

export const DB = new dbConnectorPlayerCourse();

type QuestionChecker = (answer: string, correctAnswer: string, question?: IQuestion) => boolean;

const contentQuestionChecker: QuestionChecker = () => true;

const singleChooseChecker: QuestionChecker = (answer: string, correctAnswer: string, question?: IQuestion) => {
    if (!answer && answer !== '') return false;
    if (answer === correctAnswer) return true;

    const num = Number(answer);
    if (!isNaN(num)) {
        // 1-based index
        if (question?.answers && question.answers[num - 1] === correctAnswer) return true;
        if (question?.correctAnswerIndex != null && num - 1 === question.correctAnswerIndex) return true;

        // 0-based index
        if (question?.answers && question.answers[num] === correctAnswer) return true;
        if (question?.correctAnswerIndex != null && num === question.correctAnswerIndex) return true;
    }

    if (question?.correctAnswerIndex != null && question?.answers) {
        if (question.answers[question.correctAnswerIndex] === answer) return true;
    }

    return false;
};

const selectCorrectAnswerChecker: QuestionChecker = (answer: string, correctAnswer: string, question?: IQuestion) => {
    if (!answer && answer !== '') return false;
    if (answer === correctAnswer) return true;

    const num = Number(answer);
    if (!isNaN(num)) {
        // 0-based index
        if (question?.answers && question.answers[num] === correctAnswer) return true;
        if (question?.correctAnswerIndex != null && num === question.correctAnswerIndex) return true;

        // 1-based index
        if (question?.answers && question.answers[num - 1] === correctAnswer) return true;
        if (question?.correctAnswerIndex != null && num - 1 === question.correctAnswerIndex) return true;
    }

    if (question?.correctAnswerIndex != null && question?.answers) {
        if (question.answers[question.correctAnswerIndex] === answer) return true;
    }

    return false;
};

const trueFalseChecker: QuestionChecker = (answer: string, correctAnswer: string) => {
    if (!answer && answer !== '') return false;
    const ansLower = answer.trim().toLowerCase();
    const corrLower = (correctAnswer ?? '').trim().toLowerCase();

    if (ansLower === corrLower) return true;

    const isAnsTrue = ansLower === 'prawda' || ansLower === 'true';
    const isCorrTrue = corrLower === 'prawda' || corrLower === 'true';
    if (isAnsTrue && isCorrTrue) return true;

    const isAnsFalse = ansLower === 'fałsz' || ansLower === 'falsz' || ansLower === 'false';
    const isCorrFalse = corrLower === 'fałsz' || corrLower === 'falsz' || corrLower === 'false';
    if (isAnsFalse && isCorrFalse) return true;

    return false;
};

const multiChooseChecker: QuestionChecker = (answer: string, correctAnswer: string, question?: IQuestion) => {
    try {
        if (!answer || !correctAnswer) return false;
        const parsedAns: unknown = JSON.parse(answer);
        const parsedCorr: unknown = JSON.parse(correctAnswer);

        if (!Array.isArray(parsedAns) || !Array.isArray(parsedCorr)) return false;
        if (parsedAns.length === 0 || parsedCorr.length === 0) return false;
        if (parsedAns.length !== parsedCorr.length) return false;

        const normalizeIndices = (items: unknown[]): number[] => {
            return items.map((item: unknown) => {
                if (typeof item === 'number') return item;
                if (typeof item === 'string') {
                    const asNum = Number(item);
                    if (!isNaN(asNum) && asNum.toString() === item.trim()) {
                        return asNum;
                    }
                    if (question?.answers) {
                        const idx = question.answers.indexOf(item);
                        if (idx !== -1) return idx;
                    }
                }
                return -1;
            });
        };

        const normalizedUser = normalizeIndices(parsedAns);
        const normalizedCorr = normalizeIndices(parsedCorr);

        const userSet = new Set(normalizedUser);
        const corrSet = new Set(normalizedCorr);

        if (userSet.has(-1) || corrSet.has(-1)) return false;
        if (userSet.size !== corrSet.size) return false;

        for (const item of userSet) {
            if (!corrSet.has(item)) return false;
        }

        return true;
    } catch {
        return false;
    }
};

const fitTilesChecker: QuestionChecker = (answer: string, correctAnswer: string) => {
    try {
        if (!answer || !correctAnswer) return false;
        const ansArr: unknown = JSON.parse(answer);
        const corrAnsArr: unknown = JSON.parse(correctAnswer);

        if (!Array.isArray(ansArr) || !Array.isArray(corrAnsArr)) return false;
        if (ansArr.length !== corrAnsArr.length) return false;

        const normalizeAnswers = (answers: unknown[]): number[][] => {
            return answers.map((pair: unknown) => {
                if (!Array.isArray(pair) || pair.length !== 2) {
                    throw new Error('Invalid pair format');
                }
                const a = Number(pair[0]);
                const b = Number(pair[1]);
                if (isNaN(a) || isNaN(b)) {
                    throw new Error('Invalid pair values');
                }
                return [Math.min(a, b), Math.max(a, b)];
            });
        };

        const sortPairs = (pairs: number[][]): number[][] => {
            return [...pairs].sort((a, b) => {
                if (a[0] !== b[0]) return a[0] - b[0];
                return a[1] - b[1];
            });
        };

        const sortedUser = sortPairs(normalizeAnswers(ansArr));
        const sortedCorrect = sortPairs(normalizeAnswers(corrAnsArr));

        return JSON.stringify(sortedCorrect) === JSON.stringify(sortedUser);
    } catch {
        return false;
    }
};

const checkAnswersFunctions: { [key in ConstantsCourse.Question.TYPES_ENUM]: QuestionChecker } = {
    [ConstantsCourse.Question.TYPES_ENUM.CONTENT_TEXT]: contentQuestionChecker,
    [ConstantsCourse.Question.TYPES_ENUM.CONTENT_VIDEO]: contentQuestionChecker,
    [ConstantsCourse.Question.TYPES_ENUM.FIT_TILES]: fitTilesChecker,
    [ConstantsCourse.Question.TYPES_ENUM.MULTI_CHOOSE]: multiChooseChecker,
    [ConstantsCourse.Question.TYPES_ENUM.SELECT_CORRECT_ANSWER]: selectCorrectAnswerChecker,
    [ConstantsCourse.Question.TYPES_ENUM.SINGLE_CHOOSE]: singleChooseChecker,
    [ConstantsCourse.Question.TYPES_ENUM.TRUE_FALSE]: trueFalseChecker,
};

export namespace Helpers {
    export async function createPlayerCourse(courseId: string, playerId: string): Promise<model.IPlayerCourse> {
        try {
            const playerCourse = await DB.Find.byMultipleKeys({ courseId, playerId });
            if (playerCourse.length) return playerCourse[0];
            const course = await courseService.DB.Find.byId(courseId);
            if (!course) throw ErrorsAdapter.Course.createError(ErrorsAdapter.Course.ErrorsEnum.COURSE_NOT_FOUND);

            return await DB.create({
                courseId,
                isFinished: false,
                modulesStats: (course.modules ?? []).map((mod) => ({
                    module: mod.moduleNumber,
                    status: ConstantsCourse.Module.STATUS_ENUM.NOT_STARTED,
                })),
                playerId,
                questionScores: [],
                score: 0,
            });
        } catch (error) {
            logger.error('Unable to create player course', error);
            throw error;
        }
    }

    export async function processAnswer(answerDTO: model.ProcessAnswerDTO): Promise<model.IPlayerCourse> {
        try {
            const course = await courseService.DB.Find.byId(answerDTO.courseId);
            if (!course) throw ErrorsAdapter.Course.createError(ErrorsAdapter.Course.ErrorsEnum.COURSE_NOT_FOUND);

            let playerCourse: model.IPlayerCourse;
            if (answerDTO.playerCourseId) {
                playerCourse = await DB.Find.byId(answerDTO.playerCourseId);
                if (!playerCourse || playerCourse.playerId?.toString() !== answerDTO.playerId?.toString()) {
                    throw ErrorsAdapter.Course.createError(ErrorsAdapter.Course.ErrorsEnum.PLAYER_COURSE_NOT_FOUND);
                }
            } else {
                playerCourse = await createPlayerCourse(answerDTO.courseId, answerDTO.playerId);
            }

            if (!playerCourse) throw ErrorsAdapter.Course.createError(ErrorsAdapter.Course.ErrorsEnum.PLAYER_COURSE_NOT_FOUND);

            // 1. moduł i pytanie z definicji kursu
            const module = course.modules?.[answerDTO.moduleId];
            if (!module) throw ErrorsAdapter.Course.createError(ErrorsAdapter.Course.ErrorsEnum.MODULE_NOT_FOUND);

            const question = module.questions?.[answerDTO.questionId];
            if (!question) throw ErrorsAdapter.Course.createError(ErrorsAdapter.Course.ErrorsEnum.QUESTION_NOT_FOUND);

            const moduleNumber = answerDTO.moduleId + 1;

            // 2. sprawdzenie odpowiedzi i punktacja
            const isCorrect = question.type ? checkAnswersFunctions[question.type](answerDTO.response, question.correctAnswer, question) : false;
            const points = isCorrect ? (question.maxPoints ?? 0) : 0;

            const questionScores = [...(playerCourse.questionScores ?? [])];
            const existingScoreIndex = questionScores.findIndex((qs) => qs.module === moduleNumber && qs.question === answerDTO.questionId);
            const previousPoints = existingScoreIndex >= 0 ? (questionScores[existingScoreIndex].points ?? 0) : 0;

            const questionScoreEntry: model.IQuestionScore = {
                correctAnswer: question.correctAnswer,
                module: moduleNumber,
                points,
                question: answerDTO.questionId,
                respondAt: answerDTO.respondAt,
                response: answerDTO.response,
            };

            if (existingScoreIndex >= 0) {
                questionScores[existingScoreIndex] = questionScoreEntry;
            } else {
                questionScores.push(questionScoreEntry);
            }

            // 3. status modułu (PENDING po pierwszej odpowiedzi, COMPLETED po ostatniej)
            const modulesStats = (playerCourse.modulesStats ?? []).map((stat) => ({ ...stat }));
            const moduleStatIndex = modulesStats.findIndex((stat) => stat.module === moduleNumber);

            const answeredQuestionsInModule = new Set(
                questionScores.filter((qs) => qs.module === moduleNumber).map((qs) => qs.question)
            ).size;
            const totalQuestionsInModule = module.questions?.length ?? 0;
            const moduleStatus = answeredQuestionsInModule >= totalQuestionsInModule
                ? ConstantsCourse.Module.STATUS_ENUM.COMPLETED
                : ConstantsCourse.Module.STATUS_ENUM.PENDING;

            if (moduleStatIndex >= 0) {
                modulesStats[moduleStatIndex].status = moduleStatus;
            } else {
                modulesStats.push({ module: moduleNumber, status: moduleStatus });
            }

            // 4. globalny wynik i ukończenie kursu
            const score = (playerCourse.score ?? 0) - previousPoints + points;
            const isFinished = modulesStats.length > 0 && modulesStats.every((stat) => stat.status === ConstantsCourse.Module.STATUS_ENUM.COMPLETED);

            const playerCourseUpdate: model.IPlayerCourse = {
                isFinished,
                modulesStats,
                questionScores,
                score,
            };

            return await DB.update(playerCourse._id, playerCourseUpdate);
        } catch (error) {
            logger.error('Error processing answer', error);
            throw error;
        }
    }
}
