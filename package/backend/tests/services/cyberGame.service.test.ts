import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';

import { DB, Helpers, Model } from '../../src/services/cyberGame.service';
import { CYBER_GAME_STAGE_6_DURATION_SECONDS } from '../../src/shared/cyber-game.contract';

describe('services/cyberGame.service.ts', () => {
    const originalEnv = { ...process.env };

    beforeEach(() => {
        vi.clearAllMocks();
        process.env = { ...originalEnv };
        delete process.env.CYBER_GAME_ACCESS_GATE_ENABLED;
        delete process.env.CYBER_GAME_ACCESS_CODE;
        delete process.env.CYBER_GAME_SHOW_MENU_BUTTON;
    });

    afterEach(() => {
        process.env = { ...originalEnv };
        vi.useRealTimers();
    });

    describe('Feature Flags & Access Code verification', () => {
        it('should verify access code with strict case-sensitivity (ABC123abc vs abc123abc)', () => {
            expect(Helpers.verifyAccessCode('ABC123abc')).toBe(true);
            expect(Helpers.verifyAccessCode('abc123abc')).toBe(false);
            expect(Helpers.verifyAccessCode('ABC123ABC')).toBe(false);
            expect(Helpers.verifyAccessCode('ABC123ab')).toBe(false);
            expect(Helpers.verifyAccessCode('ABC123abcd')).toBe(false);
            expect(Helpers.verifyAccessCode('')).toBe(false);
        });

        it('should read custom CYBER_GAME_ACCESS_CODE from process.env', () => {
            process.env.CYBER_GAME_ACCESS_CODE = 'SecretCode99';
            expect(Helpers.verifyAccessCode('SecretCode99')).toBe(true);
            expect(Helpers.verifyAccessCode('secretcode99')).toBe(false);
            expect(Helpers.verifyAccessCode('ABC123abc')).toBe(false);
        });

        it('should return granted: true when CYBER_GAME_ACCESS_GATE_ENABLED is false', () => {
            process.env.CYBER_GAME_ACCESS_GATE_ENABLED = 'false';

            const status = Helpers.getAccessStatus('user-1');
            expect(status).toEqual({
                gateEnabled: false,
                menuVisible: true,
                granted: true,
            });
        });

        it('should reflect CYBER_GAME_SHOW_MENU_BUTTON=false in access status', () => {
            process.env.CYBER_GAME_SHOW_MENU_BUTTON = 'false';

            const status = Helpers.getAccessStatus('user-1');
            expect(status).toEqual({
                gateEnabled: true,
                menuVisible: false,
                granted: false,
            });
        });
    });

    describe('Access token generation and verification', () => {
        it('should accept a valid access token for the same user', () => {
            const token = Helpers.generateAccessToken('user-1');
            expect(Helpers.verifyAccessToken(token, 'user-1')).toBe(true);

            const status = Helpers.getAccessStatus('user-1', token);
            expect(status.granted).toBe(true);
        });

        it('should reject an access token belonging to another user', () => {
            const tokenForUser1 = Helpers.generateAccessToken('user-1');
            expect(Helpers.verifyAccessToken(tokenForUser1, 'user-2')).toBe(false);

            const status = Helpers.getAccessStatus('user-2', tokenForUser1);
            expect(status.granted).toBe(false);
        });

        it('should reject a JWT with wrong scope or invalid signature', () => {
            const wrongScopeToken = jwt.sign(
                { id: 'user-1', scope: 'other-scope' },
                process.env.JWT_SECRET || 'cyber-game-fallback-secret'
            );
            expect(Helpers.verifyAccessToken(wrongScopeToken, 'user-1')).toBe(false);
            expect(Helpers.verifyAccessToken('invalid.jwt.token', 'user-1')).toBe(false);
            expect(Helpers.verifyAccessToken(undefined, 'user-1')).toBe(false);
        });
    });

    describe('serializeSession', () => {
        it('should never leak totpSecret in serialized session state', () => {
            const rawSession: Model.ICyberGameSession = {
                _id: 'sess-1',
                playerId: 'user-1',
                currentStage: 2,
                completedStages: [1],
                status: 'IN_PROGRESS',
                virtualTime: '10:15',
                stage1PasswordSolved: true,
                totpSecret: 'SUPER_SECRET_BASE32_KEY',
                stage6StartedAt: null,
                stage6CriticalErrors: 0,
                stage6StepProgress: 0,
                totalErrors: 1,
                resetCount: 2,
                startedAt: new Date('2026-01-01T09:00:00.000Z'),
                completedAt: null,
            };

            const serialized = Helpers.serializeSession(rawSession);

            expect(serialized).not.toHaveProperty('totpSecret');
            expect(serialized).not.toHaveProperty('playerId');
            expect(serialized).toEqual({
                currentStage: 2,
                completedStages: [1],
                status: 'IN_PROGRESS',
                virtualTime: '10:15',
                stage1PasswordSolved: true,
                stage6StartedAt: null,
                stage6RemainingSeconds: null,
                stage6CriticalErrors: 0,
                stage6StepProgress: 0,
                totalErrors: 1,
                resetCount: 2,
                startedAt: '2026-01-01T09:00:00.000Z',
                completedAt: null,
            });
        });

        it('should compute stage6RemainingSeconds when currentStage is 6 and stage6StartedAt is set', () => {
            vi.useFakeTimers();
            vi.setSystemTime(new Date('2026-01-01T10:01:00.000Z'));

            const rawSession: Model.ICyberGameSession = {
                playerId: 'user-1',
                currentStage: 6,
                completedStages: [1, 2, 3, 4, 5],
                status: 'IN_PROGRESS',
                virtualTime: '16:45',
                stage1PasswordSolved: true,
                totpSecret: 'SECRET',
                stage6StartedAt: new Date('2026-01-01T10:00:00.000Z'),
                stage6CriticalErrors: 1,
                stage6StepProgress: 2,
                totalErrors: 3,
                resetCount: 0,
                startedAt: new Date('2026-01-01T09:00:00.000Z'),
                completedAt: null,
            };

            const serialized = Helpers.serializeSession(rawSession);
            expect(serialized.stage6RemainingSeconds).toBe(CYBER_GAME_STAGE_6_DURATION_SECONDS - 60);
        });
    });

    describe('getOrCreateSession', () => {
        it('should return existing session without totpSecret when found', async () => {
            const existing: Model.ICyberGameSession = {
                _id: 'sess-1',
                playerId: 'user-1',
                currentStage: 3,
                completedStages: [1, 2],
                status: 'IN_PROGRESS',
                virtualTime: '11:45',
                stage1PasswordSolved: true,
                totpSecret: 'TOP_SECRET',
                stage6StartedAt: null,
                stage6CriticalErrors: 0,
                stage6StepProgress: 0,
                totalErrors: 2,
                resetCount: 1,
                startedAt: new Date('2026-01-01T09:00:00.000Z'),
                completedAt: null,
            };

            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            const createSpy = vi.spyOn(DB, 'create');

            const result = await Helpers.getOrCreateSession('user-1');

            expect(createSpy).not.toHaveBeenCalled();
            expect(result.currentStage).toBe(3);
            expect(result.virtualTime).toBe('11:45');
            expect(result).not.toHaveProperty('totpSecret');
        });

        it('should create a new session with defaults if not found', async () => {
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(null);
            const createSpy = vi.spyOn(DB, 'create').mockImplementation(async (payload) => ({
                _id: 'sess-new',
                ...payload,
            }));

            const result = await Helpers.getOrCreateSession('user-new');

            expect(createSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    playerId: 'user-new',
                    currentStage: 1,
                    completedStages: [],
                    status: 'IN_PROGRESS',
                    virtualTime: '09:00',
                    stage1PasswordSolved: false,
                    totpSecret: '',
                    resetCount: 0,
                })
            );
            expect(result.currentStage).toBe(1);
            expect(result.virtualTime).toBe('09:00');
            expect(result).not.toHaveProperty('totpSecret');
        });
    });

    describe('resetSession', () => {
        it('should reset session to stage 1 (09:00), clear progress/totpSecret, and increment resetCount', async () => {
            const existing: Model.ICyberGameSession = {
                _id: 'sess-1',
                playerId: 'user-1',
                currentStage: 6,
                completedStages: [1, 2, 3, 4, 5],
                status: 'COMPLETED',
                virtualTime: '17:00',
                stage1PasswordSolved: true,
                totpSecret: 'OLD_SECRET',
                stage6StartedAt: new Date('2026-01-01T16:45:00.000Z'),
                stage6CriticalErrors: 2,
                stage6StepProgress: 3,
                totalErrors: 4,
                resetCount: 2,
                startedAt: new Date('2026-01-01T09:00:00.000Z'),
                completedAt: new Date('2026-01-01T17:00:00.000Z'),
            };

            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            const updateSpy = vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({
                ...existing,
                ...payload,
            }));

            const result = await Helpers.resetSession('user-1');

            expect(updateSpy).toHaveBeenCalledWith(
                'sess-1',
                expect.objectContaining({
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
                    resetCount: 3,
                    completedAt: null,
                })
            );
            expect(result.currentStage).toBe(1);
            expect(result.virtualTime).toBe('09:00');
            expect(result.completedStages).toEqual([]);
            expect(result.status).toBe('IN_PROGRESS');
            expect(result.stage1PasswordSolved).toBe(false);
            expect(result.stage6StartedAt).toBeNull();
            expect(result.stage6RemainingSeconds).toBeNull();
            expect(result.stage6CriticalErrors).toBe(0);
            expect(result.stage6StepProgress).toBe(0);
            expect(result.resetCount).toBe(3);
            expect(result.completedAt).toBeNull();
            expect(result).not.toHaveProperty('totpSecret');
        });
    });
});
