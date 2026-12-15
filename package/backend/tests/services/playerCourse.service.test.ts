import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Helpers, DB } from '../../src/services/playerCourse.service';
import { courseService } from '../../src/services';
import { ConstantsCourse } from '../../src/core/constants';
import { IDBPlayerCourse, IPlayerCourse } from '../../src/models/PlayerCourse';
import { IDBCourse } from '../../src/models/Course';
import { ApiError } from '../../src/core/errorAdapter';

describe('services/playerCourse.service.ts', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('Helpers.createPlayerCourse', () => {
        it('should return existing player course if already created', async () => {
            const existing = [{ _id: 'pc-1', courseId: 'c-1', playerId: 'p-1' }] as unknown as IDBPlayerCourse[];
            vi.spyOn(DB.Find, 'byMultipleKeys').mockResolvedValue(existing);

            const result = await Helpers.createPlayerCourse('c-1', 'p-1');
            expect(result).toEqual(existing[0]);
        });

        it('should create new player course if not found', async () => {
            vi.spyOn(DB.Find, 'byMultipleKeys').mockResolvedValue([]);
            vi.spyOn(courseService.DB.Find, 'byId').mockResolvedValue({
                _id: 'c-1',
                modules: [{ moduleNumber: 1 }, { moduleNumber: 2 }],
            } as unknown as IDBCourse);

            const created = {
                _id: 'pc-new',
                courseId: 'c-1',
                playerId: 'p-1',
                score: 0,
                modulesStats: [
                    { module: 1, status: ConstantsCourse.Module.STATUS_ENUM.NOT_STARTED },
                    { module: 2, status: ConstantsCourse.Module.STATUS_ENUM.NOT_STARTED },
                ],
            } as unknown as IDBPlayerCourse;
            vi.spyOn(DB, 'create').mockResolvedValue(created);

            const result = await Helpers.createPlayerCourse('c-1', 'p-1');
            expect(result).toEqual(created);
        });

        it('should throw COURSE_NOT_FOUND when course does not exist', async () => {
            vi.spyOn(DB.Find, 'byMultipleKeys').mockResolvedValue([]);
            vi.spyOn(courseService.DB.Find, 'byId').mockResolvedValue(null);

            await expect(Helpers.createPlayerCourse('non-existent', 'p-1')).rejects.toThrow();
        });
    });

    describe('Helpers.processAnswer', () => {
        const mockCourse = {
            _id: 'c-1',
            modules: [
                {
                    moduleNumber: 1,
                    questions: [
                        {
                            type: ConstantsCourse.Question.TYPES_ENUM.SINGLE_CHOOSE,
                            answers: ['Option 1', 'Option 2', 'Option 3'],
                            correctAnswer: 'Option 2',
                            correctAnswerIndex: 1,
                            maxPoints: 2,
                        },
                        {
                            type: ConstantsCourse.Question.TYPES_ENUM.MULTI_CHOOSE,
                            answers: ['A', 'B', 'C', 'D'],
                            correctAnswer: JSON.stringify([0, 2]),
                            maxPoints: 3,
                        },
                        {
                            type: ConstantsCourse.Question.TYPES_ENUM.FIT_TILES,
                            correctAnswer: JSON.stringify([[0, 1], [2, 3]]),
                            maxPoints: 4,
                        },
                        {
                            type: ConstantsCourse.Question.TYPES_ENUM.CONTENT_TEXT,
                            correctAnswer: null,
                            maxPoints: 0,
                        },
                        {
                            type: ConstantsCourse.Question.TYPES_ENUM.CONTENT_VIDEO,
                            correctAnswer: null,
                            maxPoints: 1,
                        },
                        {
                            type: ConstantsCourse.Question.TYPES_ENUM.SELECT_CORRECT_ANSWER,
                            answers: ['First', 'Second', 'Third'],
                            correctAnswer: 'Second',
                            correctAnswerIndex: 1,
                            maxPoints: 2,
                        },
                        {
                            type: ConstantsCourse.Question.TYPES_ENUM.TRUE_FALSE,
                            correctAnswer: 'true',
                            maxPoints: 1,
                        },
                    ],
                },
                {
                    moduleNumber: 2,
                    questions: [
                        {
                            type: ConstantsCourse.Question.TYPES_ENUM.CONTENT_TEXT,
                            maxPoints: 0,
                        },
                    ],
                },
            ],
        } as unknown as IDBCourse;

        const baseMockPlayerCourse: IPlayerCourse = {
            _id: 'pc-1',
            courseId: 'c-1',
            playerId: 'user-legit',
            score: 0,
            questionScores: [],
            modulesStats: [
                { module: 1, status: ConstantsCourse.Module.STATUS_ENUM.NOT_STARTED },
                { module: 2, status: ConstantsCourse.Module.STATUS_ENUM.NOT_STARTED },
            ],
        };

        beforeEach(() => {
            vi.spyOn(courseService.DB.Find, 'byId').mockResolvedValue(mockCourse);
            vi.spyOn(DB.Find, 'byId').mockResolvedValue({ ...baseMockPlayerCourse } as unknown as IDBPlayerCourse);
            vi.spyOn(DB, 'update').mockImplementation(async (id: string, update: IPlayerCourse) => ({
                ...baseMockPlayerCourse,
                ...update,
            } as unknown as IDBPlayerCourse));
        });

        // 1. Ochrona IDOR
        describe('IDOR security checks', () => {
            it('should throw PLAYER_COURSE_NOT_FOUND when playerCourseId does not belong to the user', async () => {
                vi.spyOn(DB.Find, 'byId').mockResolvedValue({
                    ...baseMockPlayerCourse,
                    playerId: 'attacker-id',
                } as unknown as IDBPlayerCourse);

                await expect(
                    Helpers.processAnswer({
                        courseId: 'c-1',
                        playerCourseId: 'pc-1',
                        playerId: 'user-legit',
                        moduleId: 0,
                        questionId: 0,
                        respondAt: new Date().toISOString(),
                        response: 'Option 2',
                    })
                ).rejects.toThrow();

                try {
                    await Helpers.processAnswer({
                        courseId: 'c-1',
                        playerCourseId: 'pc-1',
                        playerId: 'user-legit',
                        moduleId: 0,
                        questionId: 0,
                        respondAt: new Date().toISOString(),
                        response: 'Option 2',
                    });
                } catch (err) {
                    const apiError = err as ApiError;
                    expect(apiError.httpCode).toBe(404);
                    expect(apiError.name).toBe('PLAYER_COURSE_NOT_FOUND');
                }
            });

            it('should throw PLAYER_COURSE_NOT_FOUND when playerCourseId does not exist', async () => {
                vi.spyOn(DB.Find, 'byId').mockResolvedValue(null);

                await expect(
                    Helpers.processAnswer({
                        courseId: 'c-1',
                        playerCourseId: 'pc-nonexistent',
                        playerId: 'user-legit',
                        moduleId: 0,
                        questionId: 0,
                        respondAt: new Date().toISOString(),
                        response: 'Option 2',
                    })
                ).rejects.toThrow();
            });
        });

        // 2. Wszystkie 7 typów pytań
        describe('Question types evaluation', () => {
            it('should evaluate CONTENT_TEXT as correct with 0 points', async () => {
                const result = await Helpers.processAnswer({
                    courseId: 'c-1',
                    playerId: 'user-legit',
                    playerCourseId: 'pc-1',
                    moduleId: 0,
                    questionId: 3,
                    respondAt: new Date().toISOString(),
                    response: '',
                });

                expect(result.questionScores?.[0].points).toBe(0);
            });

            it('should evaluate CONTENT_VIDEO as correct with maxPoints', async () => {
                const result = await Helpers.processAnswer({
                    courseId: 'c-1',
                    playerId: 'user-legit',
                    playerCourseId: 'pc-1',
                    moduleId: 0,
                    questionId: 4,
                    respondAt: new Date().toISOString(),
                    response: '',
                });

                expect(result.questionScores?.[0].points).toBe(1);
            });

            describe('SINGLE_CHOOSE', () => {
                it('should award points on exact text match', async () => {
                    const result = await Helpers.processAnswer({
                        courseId: 'c-1',
                        playerId: 'user-legit',
                        playerCourseId: 'pc-1',
                        moduleId: 0,
                        questionId: 0,
                        respondAt: new Date().toISOString(),
                        response: 'Option 2',
                    });

                    expect(result.questionScores?.[0].points).toBe(2);
                });

                it('should award points on 1-based index string ("2")', async () => {
                    const result = await Helpers.processAnswer({
                        courseId: 'c-1',
                        playerId: 'user-legit',
                        playerCourseId: 'pc-1',
                        moduleId: 0,
                        questionId: 0,
                        respondAt: new Date().toISOString(),
                        response: '2',
                    });

                    expect(result.questionScores?.[0].points).toBe(2);
                });

                it('should award points on 0-based index string ("1")', async () => {
                    const result = await Helpers.processAnswer({
                        courseId: 'c-1',
                        playerId: 'user-legit',
                        playerCourseId: 'pc-1',
                        moduleId: 0,
                        questionId: 0,
                        respondAt: new Date().toISOString(),
                        response: '1',
                    });

                    expect(result.questionScores?.[0].points).toBe(2);
                });

                it('should award 0 points on incorrect answer', async () => {
                    const result = await Helpers.processAnswer({
                        courseId: 'c-1',
                        playerId: 'user-legit',
                        playerCourseId: 'pc-1',
                        moduleId: 0,
                        questionId: 0,
                        respondAt: new Date().toISOString(),
                        response: 'Option 1',
                    });

                    expect(result.questionScores?.[0].points).toBe(0);
                });
            });

            describe('SELECT_CORRECT_ANSWER', () => {
                it('should award points on exact string match', async () => {
                    const result = await Helpers.processAnswer({
                        courseId: 'c-1',
                        playerId: 'user-legit',
                        playerCourseId: 'pc-1',
                        moduleId: 0,
                        questionId: 5,
                        respondAt: new Date().toISOString(),
                        response: 'Second',
                    });

                    expect(result.questionScores?.[0].points).toBe(2);
                });

                it('should award points on index match', async () => {
                    const result = await Helpers.processAnswer({
                        courseId: 'c-1',
                        playerId: 'user-legit',
                        playerCourseId: 'pc-1',
                        moduleId: 0,
                        questionId: 5,
                        respondAt: new Date().toISOString(),
                        response: '1',
                    });

                    expect(result.questionScores?.[0].points).toBe(2);
                });

                it('should award 0 points on wrong answer', async () => {
                    const result = await Helpers.processAnswer({
                        courseId: 'c-1',
                        playerId: 'user-legit',
                        playerCourseId: 'pc-1',
                        moduleId: 0,
                        questionId: 5,
                        respondAt: new Date().toISOString(),
                        response: 'Wrong',
                    });

                    expect(result.questionScores?.[0].points).toBe(0);
                });
            });

            describe('TRUE_FALSE', () => {
                it('should accept "true", "TRUE", "Prawda" for true answer', async () => {
                    const result1 = await Helpers.processAnswer({
                        courseId: 'c-1',
                        playerId: 'user-legit',
                        playerCourseId: 'pc-1',
                        moduleId: 0,
                        questionId: 6,
                        respondAt: new Date().toISOString(),
                        response: 'Prawda',
                    });
                    expect(result1.questionScores?.[0].points).toBe(1);

                    const result2 = await Helpers.processAnswer({
                        courseId: 'c-1',
                        playerId: 'user-legit',
                        playerCourseId: 'pc-1',
                        moduleId: 0,
                        questionId: 6,
                        respondAt: new Date().toISOString(),
                        response: 'TRUE',
                    });
                    expect(result2.questionScores?.[0].points).toBe(1);
                });

                it('should reject "false" or "Fałsz" when correct is true', async () => {
                    const result = await Helpers.processAnswer({
                        courseId: 'c-1',
                        playerId: 'user-legit',
                        playerCourseId: 'pc-1',
                        moduleId: 0,
                        questionId: 6,
                        respondAt: new Date().toISOString(),
                        response: 'Fałsz',
                    });
                    expect(result.questionScores?.[0].points).toBe(0);
                });
            });

            describe('MULTI_CHOOSE', () => {
                it('should award points when user supplies numeric array in any order', async () => {
                    const result = await Helpers.processAnswer({
                        courseId: 'c-1',
                        playerId: 'user-legit',
                        playerCourseId: 'pc-1',
                        moduleId: 0,
                        questionId: 1,
                        respondAt: new Date().toISOString(),
                        response: JSON.stringify([2, 0]),
                    });

                    expect(result.questionScores?.[0].points).toBe(3);
                });

                it('should award points when user supplies option texts matching correct indices', async () => {
                    const result = await Helpers.processAnswer({
                        courseId: 'c-1',
                        playerId: 'user-legit',
                        playerCourseId: 'pc-1',
                        moduleId: 0,
                        questionId: 1,
                        respondAt: new Date().toISOString(),
                        response: JSON.stringify(['C', 'A']),
                    });

                    expect(result.questionScores?.[0].points).toBe(3);
                });

                it('should fail when wrong option is selected or lengths differ', async () => {
                    const result1 = await Helpers.processAnswer({
                        courseId: 'c-1',
                        playerId: 'user-legit',
                        playerCourseId: 'pc-1',
                        moduleId: 0,
                        questionId: 1,
                        respondAt: new Date().toISOString(),
                        response: JSON.stringify([0, 1]),
                    });
                    expect(result1.questionScores?.[0].points).toBe(0);

                    const result2 = await Helpers.processAnswer({
                        courseId: 'c-1',
                        playerId: 'user-legit',
                        playerCourseId: 'pc-1',
                        moduleId: 0,
                        questionId: 1,
                        respondAt: new Date().toISOString(),
                        response: JSON.stringify([0]),
                    });
                    expect(result2.questionScores?.[0].points).toBe(0);
                });

                it('should safely return false on malformed JSON', async () => {
                    const result = await Helpers.processAnswer({
                        courseId: 'c-1',
                        playerId: 'user-legit',
                        playerCourseId: 'pc-1',
                        moduleId: 0,
                        questionId: 1,
                        respondAt: new Date().toISOString(),
                        response: '{ invalid json }',
                    });
                    expect(result.questionScores?.[0].points).toBe(0);
                });
            });

            describe('FIT_TILES', () => {
                it('should award points with different pair ordering and inverted pairs', async () => {
                    // Correct: [[0, 1], [2, 3]]
                    const userResponse = JSON.stringify([[3, 2], [1, 0]]);

                    const result = await Helpers.processAnswer({
                        courseId: 'c-1',
                        playerId: 'user-legit',
                        playerCourseId: 'pc-1',
                        moduleId: 0,
                        questionId: 2,
                        respondAt: new Date().toISOString(),
                        response: userResponse,
                    });

                    expect(result.questionScores?.[0].points).toBe(4);
                });

                it('should return 0 points on wrong pairs', async () => {
                    const userResponse = JSON.stringify([[0, 2], [1, 3]]);

                    const result = await Helpers.processAnswer({
                        courseId: 'c-1',
                        playerId: 'user-legit',
                        playerCourseId: 'pc-1',
                        moduleId: 0,
                        questionId: 2,
                        respondAt: new Date().toISOString(),
                        response: userResponse,
                    });

                    expect(result.questionScores?.[0].points).toBe(0);
                });

                it('should safely return false on malformed JSON', async () => {
                    const result = await Helpers.processAnswer({
                        courseId: 'c-1',
                        playerId: 'user-legit',
                        playerCourseId: 'pc-1',
                        moduleId: 0,
                        questionId: 2,
                        respondAt: new Date().toISOString(),
                        response: 'not a json',
                    });

                    expect(result.questionScores?.[0].points).toBe(0);
                });
            });
        });

        // 3. Brak duplikatów przy ponownej odpowiedzi (nadpisywanie questionScores)
        describe('Score recalculation and overwriting existing questionScores', () => {
            it('should overwrite existing answer and adjust score accordingly', async () => {
                // Initial state: user answered question 0 with 0 points
                const playerWithExisting: IPlayerCourse = {
                    ...baseMockPlayerCourse,
                    score: 0,
                    questionScores: [
                        {
                            module: 1,
                            question: 0,
                            points: 0,
                            response: 'Wrong Answer',
                            respondAt: '2026-01-01T00:00:00Z',
                        },
                    ],
                };
                vi.spyOn(DB.Find, 'byId').mockResolvedValue(playerWithExisting as unknown as IDBPlayerCourse);

                const result = await Helpers.processAnswer({
                    courseId: 'c-1',
                    playerId: 'user-legit',
                    playerCourseId: 'pc-1',
                    moduleId: 0,
                    questionId: 0,
                    respondAt: '2026-01-01T00:01:00Z',
                    response: 'Option 2', // correct -> 2 points
                });

                expect(result.questionScores?.length).toBe(1);
                expect(result.questionScores?.[0].points).toBe(2);
                expect(result.questionScores?.[0].response).toBe('Option 2');
                expect(result.score).toBe(2);
            });

            it('should reduce score when correct answer is overwritten by incorrect one', async () => {
                const playerWithExisting: IPlayerCourse = {
                    ...baseMockPlayerCourse,
                    score: 2,
                    questionScores: [
                        {
                            module: 1,
                            question: 0,
                            points: 2,
                            response: 'Option 2',
                            respondAt: '2026-01-01T00:00:00Z',
                        },
                    ],
                };
                vi.spyOn(DB.Find, 'byId').mockResolvedValue(playerWithExisting as unknown as IDBPlayerCourse);

                const result = await Helpers.processAnswer({
                    courseId: 'c-1',
                    playerId: 'user-legit',
                    playerCourseId: 'pc-1',
                    moduleId: 0,
                    questionId: 0,
                    respondAt: '2026-01-01T00:01:00Z',
                    response: 'Option 1', // wrong -> 0 points
                });

                expect(result.questionScores?.length).toBe(1);
                expect(result.questionScores?.[0].points).toBe(0);
                expect(result.score).toBe(0);
            });
        });

        // 4. modulesStats and course completion
        describe('Module stats and completion logic', () => {
            it('should set module to PENDING when not all questions answered', async () => {
                const result = await Helpers.processAnswer({
                    courseId: 'c-1',
                    playerId: 'user-legit',
                    playerCourseId: 'pc-1',
                    moduleId: 0,
                    questionId: 0,
                    respondAt: new Date().toISOString(),
                    response: 'Option 2',
                });

                const mod1Stat = result.modulesStats?.find((m) => m.module === 1);
                expect(mod1Stat?.status).toBe(ConstantsCourse.Module.STATUS_ENUM.PENDING);
                expect(result.isFinished).toBe(false);
            });

            it('should set module to COMPLETED when all questions answered and mark course finished if all modules are completed', async () => {
                // Module 2 has 1 question (index 0). Let's answer it:
                const result = await Helpers.processAnswer({
                    courseId: 'c-1',
                    playerId: 'user-legit',
                    playerCourseId: 'pc-1',
                    moduleId: 1, // Module 2 (0-based)
                    questionId: 0,
                    respondAt: new Date().toISOString(),
                    response: 'anything',
                });

                const mod2Stat = result.modulesStats?.find((m) => m.module === 2);
                expect(mod2Stat?.status).toBe(ConstantsCourse.Module.STATUS_ENUM.COMPLETED);
            });

            it('should mark isFinished as true when all modules are COMPLETED', async () => {
                const completedPlayerCourse: IPlayerCourse = {
                    ...baseMockPlayerCourse,
                    modulesStats: [
                        { module: 1, status: ConstantsCourse.Module.STATUS_ENUM.COMPLETED },
                        { module: 2, status: ConstantsCourse.Module.STATUS_ENUM.PENDING },
                    ],
                };
                vi.spyOn(DB.Find, 'byId').mockResolvedValue(completedPlayerCourse as unknown as IDBPlayerCourse);

                const result = await Helpers.processAnswer({
                    courseId: 'c-1',
                    playerId: 'user-legit',
                    playerCourseId: 'pc-1',
                    moduleId: 1,
                    questionId: 0,
                    respondAt: new Date().toISOString(),
                    response: 'done',
                });

                expect(result.isFinished).toBe(true);
            });
        });

        // 5. Obsługa błędów struktur danych
        describe('Error handling', () => {
            it('should throw COURSE_NOT_FOUND when course is missing', async () => {
                vi.spyOn(courseService.DB.Find, 'byId').mockResolvedValue(null);

                await expect(
                    Helpers.processAnswer({
                        courseId: 'c-missing',
                        playerId: 'user-legit',
                        moduleId: 0,
                        questionId: 0,
                        respondAt: new Date().toISOString(),
                    })
                ).rejects.toThrow();
            });

            it('should throw MODULE_NOT_FOUND when moduleId is out of range', async () => {
                await expect(
                    Helpers.processAnswer({
                        courseId: 'c-1',
                        playerId: 'user-legit',
                        playerCourseId: 'pc-1',
                        moduleId: 99,
                        questionId: 0,
                        respondAt: new Date().toISOString(),
                    })
                ).rejects.toThrow();
            });

            it('should throw QUESTION_NOT_FOUND when questionId is out of range', async () => {
                await expect(
                    Helpers.processAnswer({
                        courseId: 'c-1',
                        playerId: 'user-legit',
                        playerCourseId: 'pc-1',
                        moduleId: 0,
                        questionId: 99,
                        respondAt: new Date().toISOString(),
                    })
                ).rejects.toThrow();
            });
        });
    });
});
