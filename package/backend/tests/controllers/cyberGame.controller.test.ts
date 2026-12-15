import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextFunction, Request, Response, Router } from 'express';

import setupCyberGame from '../../src/controllers/cyberGame.controller';
import { generateTotpToken } from '../../src/helpers/totp';
import { cyberGameService } from '../../src/services';
import { CYBER_GAME_ACCESS_HEADER } from '../../src/shared/cyber-game.contract';
import { appRoute } from '../../src/shared/route';

describe('Cyber Game Controller', () => {
    type RouteHandler = (req: Request, res: Response, next: NextFunction) => Promise<unknown> | unknown;
    let routes: Record<string, RouteHandler[]>;
    let mockRouter: Router;
    const originalEnv = { ...process.env };

    beforeEach(() => {
        vi.clearAllMocks();
        process.env = { ...originalEnv };
        delete process.env.CYBER_GAME_ACCESS_GATE_ENABLED;
        delete process.env.CYBER_GAME_ACCESS_CODE;
        delete process.env.CYBER_GAME_SHOW_MENU_BUTTON;

        routes = {};
        mockRouter = {
            get: vi.fn((path: string, ...handlers: RouteHandler[]) => {
                routes[`GET ${path}`] = handlers;
            }),
            post: vi.fn((path: string, ...handlers: RouteHandler[]) => {
                routes[`POST ${path}`] = handlers;
            }),
        } as unknown as Router;

        setupCyberGame(mockRouter);
    });

    afterEach(() => {
        process.env = { ...originalEnv };
    });

    const createRes = () => {
        const res = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn().mockReturnThis(),
            send: vi.fn().mockReturnThis(),
        };
        return res as unknown as Response & typeof res;
    };

    const runPipeline = async (handlers: RouteHandler[], req: Request, res: Response) => {
        // Skip index 0 (security.validateAuthenticatedRequest), which sets req.params.userId in production
        for (let i = 1; i < handlers.length; i += 1) {
            let nextCalled = false;
            const next: NextFunction = () => {
                nextCalled = true;
            };
            await handlers[i](req, res, next);
            if (!nextCalled) {
                break;
            }
        }
    };

    it('should register all Stage 1-6 cyber game routes', () => {
        const routeMap = appRoute.getMap().cyberGame;
        expect(routes[`GET ${routeMap.access}`]).toBeDefined();
        expect(routes[`POST ${routeMap.verifyAccess}`]).toBeDefined();
        expect(routes[`GET ${routeMap.session}`]).toBeDefined();
        expect(routes[`POST ${routeMap.resetSession}`]).toBeDefined();
        expect(routes[`POST ${routeMap.stage1Passphrase}`]).toBeDefined();
        expect(routes[`POST ${routeMap.stage1Mfa}`]).toBeDefined();
        expect(routes[`POST ${routeMap.stage2Action}`]).toBeDefined();
        expect(routes[`POST ${routeMap.stage3Correction}`]).toBeDefined();
        expect(routes[`POST ${routeMap.stage4Report}`]).toBeDefined();
        expect(routes[`POST ${routeMap.stage5Incident}`]).toBeDefined();
        expect(routes[`POST ${routeMap.stage6Command}`]).toBeDefined();
    });

    describe('GET /api/cyber-game/access', () => {
        it('should return 200 with granted: false when gate is enabled and no token is sent', async () => {
            const handlers = routes[`GET ${appRoute.getMap().cyberGame.access}`];
            const req = { params: { userId: 'u1' }, headers: {} } as unknown as Request;
            const res = createRes();

            await runPipeline(handlers, req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                gateEnabled: true,
                menuVisible: true,
                granted: false,
            });
        });

        it('should return 200 with granted: true when valid token is sent', async () => {
            const token = cyberGameService.Helpers.generateAccessToken('u1');
            const handlers = routes[`GET ${appRoute.getMap().cyberGame.access}`];
            const req = {
                params: { userId: 'u1' },
                headers: { [CYBER_GAME_ACCESS_HEADER]: token },
            } as unknown as Request;
            const res = createRes();

            await runPipeline(handlers, req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                gateEnabled: true,
                menuVisible: true,
                granted: true,
            });
        });
    });

    describe('POST /api/cyber-game/access/verify', () => {
        it('should return 200 and accessToken when code matches exact case (ABC123abc)', async () => {
            const handlers = routes[`POST ${appRoute.getMap().cyberGame.verifyAccess}`];
            const req = {
                params: { userId: 'u1' },
                body: { code: 'ABC123abc' },
                headers: {},
            } as unknown as Request;
            const res = createRes();

            await runPipeline(handlers, req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                granted: true,
                accessToken: expect.any(String),
            });
        });

        it('should return 403 INVALID_ACCESS_CODE when code has wrong case or is invalid', async () => {
            const handlers = routes[`POST ${appRoute.getMap().cyberGame.verifyAccess}`];
            const req = {
                params: { userId: 'u1' },
                body: { code: 'abc123abc' },
                headers: {},
            } as unknown as Request;
            const res = createRes();

            await runPipeline(handlers, req, res);

            expect(res.status).toHaveBeenCalledWith(403);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    name: 'INVALID_ACCESS_CODE',
                    httpCode: 403,
                    success: false,
                })
            );
        });
    });

    describe('GET /api/cyber-game/session & requireCyberGameAccess middleware', () => {
        it('should return 403 ACCESS_REQUIRED when accessing /session without token', async () => {
            const handlers = routes[`GET ${appRoute.getMap().cyberGame.session}`];
            const req = { params: { userId: 'u1' }, headers: {} } as unknown as Request;
            const res = createRes();

            await runPipeline(handlers, req, res);

            expect(res.status).toHaveBeenCalledWith(403);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    name: 'ACCESS_REQUIRED',
                    httpCode: 403,
                    success: false,
                })
            );
        });

        it('should return 403 ACCESS_REQUIRED when using another user token', async () => {
            const otherUserToken = cyberGameService.Helpers.generateAccessToken('u2');
            const handlers = routes[`GET ${appRoute.getMap().cyberGame.session}`];
            const req = {
                params: { userId: 'u1' },
                headers: { [CYBER_GAME_ACCESS_HEADER]: otherUserToken },
            } as unknown as Request;
            const res = createRes();

            await runPipeline(handlers, req, res);

            expect(res.status).toHaveBeenCalledWith(403);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    name: 'ACCESS_REQUIRED',
                    success: false,
                })
            );
        });

        it('should return 200 with session state when valid token is provided', async () => {
            const token = cyberGameService.Helpers.generateAccessToken('u1');
            const existingSession: cyberGameService.Model.ICyberGameSession = {
                _id: 's1',
                playerId: 'u1',
                currentStage: 1,
                completedStages: [],
                status: 'IN_PROGRESS',
                virtualTime: '09:00',
                stage1PasswordSolved: false,
                totpSecret: 'SECRET_SHOULD_NOT_LEAK',
                stage6StartedAt: null,
                stage6CriticalErrors: 0,
                stage6StepProgress: 0,
                totalErrors: 0,
                resetCount: 0,
                startedAt: new Date('2026-01-01T09:00:00.000Z'),
                completedAt: null,
            };

            vi.spyOn(cyberGameService.DB.Find, 'byIndex').mockResolvedValueOnce(
                existingSession as unknown as cyberGameService.Model.IDBCyberGameSession
            );

            const handlers = routes[`GET ${appRoute.getMap().cyberGame.session}`];
            const req = {
                params: { userId: 'u1' },
                headers: { [CYBER_GAME_ACCESS_HEADER]: token },
            } as unknown as Request;
            const res = createRes();

            await runPipeline(handlers, req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    currentStage: 1,
                    virtualTime: '09:00',
                    status: 'IN_PROGRESS',
                })
            );
            const sentPayload = res.json.mock.calls[0][0] as Record<string, unknown>;
            expect(sentPayload).not.toHaveProperty('totpSecret');
        });

        it('should return 200 without token when Feature Flag CYBER_GAME_ACCESS_GATE_ENABLED=false', async () => {
            process.env.CYBER_GAME_ACCESS_GATE_ENABLED = 'false';

            vi.spyOn(cyberGameService.DB.Find, 'byIndex').mockResolvedValueOnce(null);
            vi.spyOn(cyberGameService.DB, 'create').mockImplementation(async (payload) => ({
                _id: 's-new',
                ...payload,
            }));

            const handlers = routes[`GET ${appRoute.getMap().cyberGame.session}`];
            const req = { params: { userId: 'u1' }, headers: {} } as unknown as Request;
            const res = createRes();

            await runPipeline(handlers, req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    currentStage: 1,
                    virtualTime: '09:00',
                    status: 'IN_PROGRESS',
                })
            );
        });
    });

    describe('POST /api/cyber-game/session/reset', () => {
        it('should return 403 ACCESS_REQUIRED without token when gate is enabled', async () => {
            const handlers = routes[`POST ${appRoute.getMap().cyberGame.resetSession}`];
            const req = { params: { userId: 'u1' }, headers: {} } as unknown as Request;
            const res = createRes();

            await runPipeline(handlers, req, res);

            expect(res.status).toHaveBeenCalledWith(403);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    name: 'ACCESS_REQUIRED',
                    success: false,
                })
            );
        });

        it('should return 200 with reset session when valid token is provided', async () => {
            const token = cyberGameService.Helpers.generateAccessToken('u1');
            const existingSession: cyberGameService.Model.ICyberGameSession = {
                _id: 's1',
                playerId: 'u1',
                currentStage: 4,
                completedStages: [1, 2, 3],
                status: 'IN_PROGRESS',
                virtualTime: '13:30',
                stage1PasswordSolved: true,
                totpSecret: 'OLD_SECRET',
                stage6StartedAt: null,
                stage6CriticalErrors: 0,
                stage6StepProgress: 0,
                totalErrors: 2,
                resetCount: 0,
                startedAt: new Date('2026-01-01T09:00:00.000Z'),
                completedAt: null,
            };

            vi.spyOn(cyberGameService.DB.Find, 'byIndex').mockResolvedValueOnce(
                existingSession as unknown as cyberGameService.Model.IDBCyberGameSession
            );
            vi.spyOn(cyberGameService.DB, 'update').mockImplementation(async (_id, payload) => ({
                ...existingSession,
                ...payload,
            }));

            const handlers = routes[`POST ${appRoute.getMap().cyberGame.resetSession}`];
            const req = {
                params: { userId: 'u1' },
                headers: { [CYBER_GAME_ACCESS_HEADER]: token },
            } as unknown as Request;
            const res = createRes();

            await runPipeline(handlers, req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    currentStage: 1,
                    virtualTime: '09:00',
                    completedStages: [],
                    resetCount: 1,
                })
            );
        });
    });

    describe('POST /api/cyber-game/stage/1/passphrase', () => {
        it('should return 403 ACCESS_REQUIRED when access token is missing', async () => {
            const handlers = routes[`POST ${appRoute.getMap().cyberGame.stage1Passphrase}`];
            const req = {
                params: { userId: 'u1' },
                body: { passphrase: 'safe guard cyber vault' },
                headers: {},
            } as unknown as Request;
            const res = createRes();

            await runPipeline(handlers, req, res);

            expect(res.status).toHaveBeenCalledWith(403);
            expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ name: 'ACCESS_REQUIRED' }));
        });

        it('should throw VALIDATION_ERROR when passphrase is missing', async () => {
            const token = cyberGameService.Helpers.generateAccessToken('u1');
            const handlers = routes[`POST ${appRoute.getMap().cyberGame.stage1Passphrase}`];
            const req = {
                params: { userId: 'u1' },
                body: {},
                headers: { [CYBER_GAME_ACCESS_HEADER]: token },
            } as unknown as Request;
            const res = createRes();

            await expect(runPipeline(handlers, req, res)).rejects.toMatchObject({
                name: 'VALIDATION_ERROR',
            });
        });

        it('should return 200 with mfaSetup and use req.params.userId (IDOR safe)', async () => {
            const token = cyberGameService.Helpers.generateAccessToken('u1');
            const existingSession: cyberGameService.Model.ICyberGameSession = {
                _id: 's1',
                playerId: 'u1',
                currentStage: 1,
                completedStages: [],
                status: 'IN_PROGRESS',
                virtualTime: '09:00',
                stage1PasswordSolved: false,
                totpSecret: '',
                stage6StartedAt: null,
                stage6CriticalErrors: 0,
                stage6StepProgress: 0,
                totalErrors: 0,
                resetCount: 0,
                startedAt: new Date('2026-01-01T09:00:00.000Z'),
                completedAt: null,
            };

            const findSpy = vi
                .spyOn(cyberGameService.DB.Find, 'byIndex')
                .mockResolvedValueOnce(existingSession as unknown as cyberGameService.Model.IDBCyberGameSession);
            vi.spyOn(cyberGameService.DB, 'update').mockImplementation(async (_id, payload) => ({
                ...existingSession,
                ...payload,
            }));

            const handlers = routes[`POST ${appRoute.getMap().cyberGame.stage1Passphrase}`];
            const req = {
                params: { userId: 'u1' },
                body: { passphrase: 'safe-guard-cyber-vault' },
                headers: { [CYBER_GAME_ACCESS_HEADER]: token },
            } as unknown as Request;
            const res = createRes();

            await runPipeline(handlers, req, res);

            expect(findSpy).toHaveBeenCalledWith('playerId', 'u1', 1);
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    valid: true,
                    feedbackKey: 'cyberGame.stage1.feedback.passphraseAccepted',
                    mfaSetup: expect.objectContaining({
                        qrDataUrl: expect.stringMatching(/^data:image\/png;base64,/),
                        manualSecret: expect.any(String),
                    }),
                })
            );
        });
    });

    describe('POST /api/cyber-game/stage/1/mfa', () => {
        it('should verify TOTP token and advance to stage 2', async () => {
            const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
            const token = cyberGameService.Helpers.generateAccessToken('u1');
            const existingSession: cyberGameService.Model.ICyberGameSession = {
                _id: 's1',
                playerId: 'u1',
                currentStage: 1,
                completedStages: [],
                status: 'IN_PROGRESS',
                virtualTime: '09:00',
                stage1PasswordSolved: true,
                totpSecret: secret,
                stage6StartedAt: null,
                stage6CriticalErrors: 0,
                stage6StepProgress: 0,
                totalErrors: 0,
                resetCount: 0,
                startedAt: new Date('2026-01-01T09:00:00.000Z'),
                completedAt: null,
            };

            vi.spyOn(cyberGameService.DB.Find, 'byIndex').mockResolvedValueOnce(
                existingSession as unknown as cyberGameService.Model.IDBCyberGameSession
            );
            vi.spyOn(cyberGameService.DB, 'update').mockImplementation(async (_id, payload) => ({
                ...existingSession,
                ...payload,
            }));

            const handlers = routes[`POST ${appRoute.getMap().cyberGame.stage1Mfa}`];
            const req = {
                params: { userId: 'u1' },
                body: { token: generateTotpToken(secret) },
                headers: { [CYBER_GAME_ACCESS_HEADER]: token },
            } as unknown as Request;
            const res = createRes();

            await runPipeline(handlers, req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    valid: true,
                    feedbackKey: 'cyberGame.stage1.feedback.completed',
                    session: expect.objectContaining({
                        currentStage: 2,
                        virtualTime: '10:15',
                        completedStages: [1],
                    }),
                })
            );
        });
    });

    describe('POST /api/cyber-game/stage/2/action', () => {
        it('should return 400 INVALID_STAGE when player is not on stage 2', async () => {
            const token = cyberGameService.Helpers.generateAccessToken('u1');
            const existingSession: cyberGameService.Model.ICyberGameSession = {
                _id: 's1',
                playerId: 'u1',
                currentStage: 1,
                completedStages: [],
                status: 'IN_PROGRESS',
                virtualTime: '09:00',
                stage1PasswordSolved: false,
                totpSecret: '',
                stage6StartedAt: null,
                stage6CriticalErrors: 0,
                stage6StepProgress: 0,
                totalErrors: 0,
                resetCount: 0,
                startedAt: new Date('2026-01-01T09:00:00.000Z'),
                completedAt: null,
            };

            vi.spyOn(cyberGameService.DB.Find, 'byIndex').mockResolvedValueOnce(
                existingSession as unknown as cyberGameService.Model.IDBCyberGameSession
            );

            const handlers = routes[`POST ${appRoute.getMap().cyberGame.stage2Action}`];
            const req = {
                params: { userId: 'u1' },
                body: { action: 'BLOCK', domain: 'eco-packag1ng.com' },
                headers: { [CYBER_GAME_ACCESS_HEADER]: token },
            } as unknown as Request;
            const res = createRes();

            await runPipeline(handlers, req, res);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    name: 'INVALID_STAGE',
                    httpCode: 400,
                    success: false,
                })
            );
        });

        it('should return 200 and advance to stage 3 when blocking eco-packag1ng.com', async () => {
            const token = cyberGameService.Helpers.generateAccessToken('u1');
            const existingSession: cyberGameService.Model.ICyberGameSession = {
                _id: 's1',
                playerId: 'u1',
                currentStage: 2,
                completedStages: [1],
                status: 'IN_PROGRESS',
                virtualTime: '10:15',
                stage1PasswordSolved: true,
                totpSecret: 'SECRET',
                stage6StartedAt: null,
                stage6CriticalErrors: 0,
                stage6StepProgress: 0,
                totalErrors: 0,
                resetCount: 0,
                startedAt: new Date('2026-01-01T09:00:00.000Z'),
                completedAt: null,
            };

            vi.spyOn(cyberGameService.DB.Find, 'byIndex').mockResolvedValueOnce(
                existingSession as unknown as cyberGameService.Model.IDBCyberGameSession
            );
            vi.spyOn(cyberGameService.DB, 'update').mockImplementation(async (_id, payload) => ({
                ...existingSession,
                ...payload,
            }));

            const handlers = routes[`POST ${appRoute.getMap().cyberGame.stage2Action}`];
            const req = {
                params: { userId: 'u1' },
                body: { action: 'BLOCK', domain: 'eco-packag1ng.com' },
                headers: { [CYBER_GAME_ACCESS_HEADER]: token },
            } as unknown as Request;
            const res = createRes();

            await runPipeline(handlers, req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    valid: true,
                    feedbackKey: 'cyberGame.stage2.feedback.completed',
                    session: expect.objectContaining({
                        currentStage: 3,
                        virtualTime: '11:45',
                        completedStages: [1, 2],
                    }),
                })
            );
        });
    });

    describe('POST /api/cyber-game/stage/3/correction', () => {
        it('should return 200 and advance to stage 4 when CRAP, year 2015, and statementId are valid', async () => {
            const token = cyberGameService.Helpers.generateAccessToken('u1');
            const existingSession: cyberGameService.Model.ICyberGameSession = {
                _id: 's1',
                playerId: 'u1',
                currentStage: 3,
                completedStages: [1, 2],
                status: 'IN_PROGRESS',
                virtualTime: '11:45',
                stage1PasswordSolved: true,
                totpSecret: 'SECRET',
                stage6StartedAt: null,
                stage6CriticalErrors: 0,
                stage6StepProgress: 0,
                totalErrors: 0,
                resetCount: 0,
                startedAt: new Date('2026-01-01T09:00:00.000Z'),
                completedAt: null,
            };

            vi.spyOn(cyberGameService.DB.Find, 'byIndex').mockResolvedValueOnce(
                existingSession as unknown as cyberGameService.Model.IDBCyberGameSession
            );
            vi.spyOn(cyberGameService.DB, 'update').mockImplementation(async (_id, payload) => ({
                ...existingSession,
                ...payload,
            }));

            const handlers = routes[`POST ${appRoute.getMap().cyberGame.stage3Correction}`];
            const req = {
                params: { userId: 'u1' },
                body: {
                    crapViolations: ['authority', 'currency'],
                    originalYear: 2015,
                    statementId: 'factual_correction_2015',
                },
                headers: { [CYBER_GAME_ACCESS_HEADER]: token },
            } as unknown as Request;
            const res = createRes();

            await runPipeline(handlers, req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    valid: true,
                    feedbackKey: 'cyberGame.stage3.feedback.completed',
                    session: expect.objectContaining({
                        currentStage: 4,
                        virtualTime: '13:30',
                        completedStages: [1, 2, 3],
                    }),
                })
            );
        });
    });

    describe('POST /api/cyber-game/stage/4/report', () => {
        it('should return 200 and advance to stage 5 (15:00) on valid Exclusion + @Art_Dirrector', async () => {
            const token = cyberGameService.Helpers.generateAccessToken('u1');
            const existingSession: cyberGameService.Model.ICyberGameSession = {
                _id: 's1',
                playerId: 'u1',
                currentStage: 4,
                completedStages: [1, 2, 3],
                status: 'IN_PROGRESS',
                virtualTime: '13:30',
                stage1PasswordSolved: true,
                totpSecret: 'SECRET',
                stage6StartedAt: null,
                stage6CriticalErrors: 0,
                stage6StepProgress: 0,
                totalErrors: 0,
                resetCount: 0,
                startedAt: new Date('2026-01-01T09:00:00.000Z'),
                completedAt: null,
            };

            const findSpy = vi
                .spyOn(cyberGameService.DB.Find, 'byIndex')
                .mockResolvedValueOnce(existingSession as unknown as cyberGameService.Model.IDBCyberGameSession);
            vi.spyOn(cyberGameService.DB, 'update').mockImplementation(async (_id, payload) => ({
                ...existingSession,
                ...payload,
            }));

            const handlers = routes[`POST ${appRoute.getMap().cyberGame.stage4Report}`];
            const req = {
                params: { userId: 'u1' },
                body: { category: 'Exclusion', fakeHandle: '@Art_Dirrector' },
                headers: { [CYBER_GAME_ACCESS_HEADER]: token },
            } as unknown as Request;
            const res = createRes();

            await runPipeline(handlers, req, res);

            expect(findSpy).toHaveBeenCalledWith('playerId', 'u1', 1);
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    valid: true,
                    feedbackKey: 'cyberGame.stage4.feedback.completed',
                    session: expect.objectContaining({
                        currentStage: 5,
                        virtualTime: '15:00',
                        completedStages: [1, 2, 3, 4],
                    }),
                })
            );
        });
    });

    describe('POST /api/cyber-game/stage/5/incident', () => {
        it('should return 200 and advance to stage 6 (16:45) on valid 3 tags and 198.51.100.73', async () => {
            const token = cyberGameService.Helpers.generateAccessToken('u1');
            const existingSession: cyberGameService.Model.ICyberGameSession = {
                _id: 's1',
                playerId: 'u1',
                currentStage: 5,
                completedStages: [1, 2, 3, 4],
                status: 'IN_PROGRESS',
                virtualTime: '15:00',
                stage1PasswordSolved: true,
                totpSecret: 'SECRET',
                stage6StartedAt: null,
                stage6CriticalErrors: 0,
                stage6StepProgress: 0,
                totalErrors: 0,
                resetCount: 0,
                startedAt: new Date('2026-01-01T09:00:00.000Z'),
                completedAt: null,
            };

            vi.spyOn(cyberGameService.DB.Find, 'byIndex').mockResolvedValueOnce(
                existingSession as unknown as cyberGameService.Model.IDBCyberGameSession
            );
            vi.spyOn(cyberGameService.DB, 'update').mockImplementation(async (_id, payload) => ({
                ...existingSession,
                ...payload,
            }));

            const handlers = routes[`POST ${appRoute.getMap().cyberGame.stage5Incident}`];
            const req = {
                params: { userId: 'u1' },
                body: {
                    tags: ['open_wifi', 'mitm', 'credential_stuffing'],
                    maliciousIp: '198.51.100.73',
                },
                headers: { [CYBER_GAME_ACCESS_HEADER]: token },
            } as unknown as Request;
            const res = createRes();

            await runPipeline(handlers, req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    valid: true,
                    feedbackKey: 'cyberGame.stage5.feedback.completed',
                    session: expect.objectContaining({
                        currentStage: 6,
                        virtualTime: '16:45',
                        completedStages: [1, 2, 3, 4, 5],
                    }),
                })
            );
        });
    });

    describe('POST /api/cyber-game/stage/6/command', () => {
        it('should throw VALIDATION_ERROR when command is not in STAGE_6_ALL_COMMANDS', async () => {
            const token = cyberGameService.Helpers.generateAccessToken('u1');
            const handlers = routes[`POST ${appRoute.getMap().cyberGame.stage6Command}`];
            const req = {
                params: { userId: 'u1' },
                body: { command: 'INVALID_CMD' },
                headers: { [CYBER_GAME_ACCESS_HEADER]: token },
            } as unknown as Request;
            const res = createRes();

            await expect(runPipeline(handlers, req, res)).rejects.toMatchObject({
                name: 'VALIDATION_ERROR',
            });
        });

        it('should allow incomplete certReport to reach service and return incompleteCertReport without BSOD', async () => {
            const token = cyberGameService.Helpers.generateAccessToken('u1');
            const existingSession: cyberGameService.Model.ICyberGameSession = {
                _id: 's1',
                playerId: 'u1',
                currentStage: 6,
                completedStages: [1, 2, 3, 4, 5],
                status: 'IN_PROGRESS',
                virtualTime: '16:45',
                stage1PasswordSolved: true,
                totpSecret: 'SECRET',
                stage6StartedAt: new Date(),
                stage6CriticalErrors: 0,
                stage6StepProgress: 3,
                totalErrors: 0,
                resetCount: 0,
                startedAt: new Date('2026-01-01T09:00:00.000Z'),
                completedAt: null,
            };

            vi.spyOn(cyberGameService.DB.Find, 'byIndex').mockResolvedValueOnce(
                existingSession as unknown as cyberGameService.Model.IDBCyberGameSession
            );

            const handlers = routes[`POST ${appRoute.getMap().cyberGame.stage6Command}`];
            const req = {
                params: { userId: 'u1' },
                body: {
                    command: 'SEND_CERT_REPORT',
                    certReport: { summary: '', affectedAsset: '', actionsTaken: [] },
                },
                headers: { [CYBER_GAME_ACCESS_HEADER]: token },
            } as unknown as Request;
            const res = createRes();

            await runPipeline(handlers, req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    valid: false,
                    criticalError: false,
                    triggeredBsod: false,
                    feedbackKey: 'cyberGame.stage6.feedback.incompleteCertReport',
                })
            );
        });

        it('should complete stage 6 and return status COMPLETED (17:00) on SEND_CERT_REPORT with valid certReport', async () => {
            const token = cyberGameService.Helpers.generateAccessToken('u1');
            const existingSession: cyberGameService.Model.ICyberGameSession = {
                _id: 's1',
                playerId: 'u1',
                currentStage: 6,
                completedStages: [1, 2, 3, 4, 5],
                status: 'IN_PROGRESS',
                virtualTime: '16:45',
                stage1PasswordSolved: true,
                totpSecret: 'SECRET',
                stage6StartedAt: new Date(),
                stage6CriticalErrors: 0,
                stage6StepProgress: 3,
                totalErrors: 0,
                resetCount: 0,
                startedAt: new Date('2026-01-01T09:00:00.000Z'),
                completedAt: null,
            };

            vi.spyOn(cyberGameService.DB.Find, 'byIndex').mockResolvedValueOnce(
                existingSession as unknown as cyberGameService.Model.IDBCyberGameSession
            );
            vi.spyOn(cyberGameService.DB, 'update').mockImplementation(async (_id, payload) => ({
                ...existingSession,
                ...payload,
            }));

            const handlers = routes[`POST ${appRoute.getMap().cyberGame.stage6Command}`];
            const req = {
                params: { userId: 'u1' },
                body: {
                    command: 'SEND_CERT_REPORT',
                    certReport: {
                        summary: 'Disconnected workstation, killed process, restored backups.',
                        affectedAsset: 'HR-WS-01',
                        actionsTaken: ['DISCONNECT_NETWORK', 'FORCE_QUIT', 'RESTORE_BACKUPS'],
                    },
                },
                headers: { [CYBER_GAME_ACCESS_HEADER]: token },
            } as unknown as Request;
            const res = createRes();

            await runPipeline(handlers, req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    valid: true,
                    criticalError: false,
                    triggeredBsod: false,
                    feedbackKey: 'cyberGame.stage6.feedback.completed',
                    session: expect.objectContaining({
                        status: 'COMPLETED',
                        virtualTime: '17:00',
                        completedStages: [1, 2, 3, 4, 5, 6],
                    }),
                })
            );
        });
    });
});
