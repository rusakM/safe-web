import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';

import { DB, Helpers, Model } from '../../src/services/cyberGame.service';
import { generateTotpToken } from '../../src/helpers/totp';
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
            expect(result.mfaSetup).toBeUndefined();
        });

        it('should include mfaSetup on F5 refresh when currentStage is 1 and stage1PasswordSolved is true', async () => {
            const existing: Model.ICyberGameSession = {
                _id: 'sess-1',
                playerId: 'user-1',
                currentStage: 1,
                completedStages: [],
                status: 'IN_PROGRESS',
                virtualTime: '09:00',
                stage1PasswordSolved: true,
                totpSecret: 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ',
                stage6StartedAt: null,
                stage6CriticalErrors: 0,
                stage6StepProgress: 0,
                totalErrors: 0,
                resetCount: 0,
                startedAt: new Date('2026-01-01T09:00:00.000Z'),
                completedAt: null,
            };

            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);

            const result = await Helpers.getOrCreateSession('user-1');

            expect(result.currentStage).toBe(1);
            expect(result.stage1PasswordSolved).toBe(true);
            expect(result).not.toHaveProperty('totpSecret');
            expect(result.mfaSetup).toEqual({
                otpauthUrl: expect.stringContaining('otpauth://totp/TrendStore:'),
                qrDataUrl: expect.stringMatching(/^data:image\/png;base64,/),
                manualSecret: 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ',
            });
        });

        it('should set stage6StartedAt when resuming stage 6 IN_PROGRESS session without stage6StartedAt', async () => {
            const existing: Model.ICyberGameSession = {
                _id: 'sess-6',
                playerId: 'user-1',
                currentStage: 6,
                completedStages: [1, 2, 3, 4, 5],
                status: 'IN_PROGRESS',
                virtualTime: '16:45',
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

            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            const updateSpy = vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({
                ...existing,
                ...payload,
            }));

            const result = await Helpers.getOrCreateSession('user-1');

            expect(updateSpy).toHaveBeenCalledWith('sess-6', { stage6StartedAt: expect.any(Date) });
            expect(result.currentStage).toBe(6);
            expect(result.stage6StartedAt).not.toBeNull();
            expect(result.stage6RemainingSeconds).toBeGreaterThan(0);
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

    describe('Stage 1: verifyStage1Passphrase & verifyStage1Mfa', () => {
        const makeStage1Session = (overrides: Partial<Model.ICyberGameSession> = {}): Model.ICyberGameSession => ({
            _id: 'sess-1',
            playerId: 'user-1',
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
            ...overrides,
        });

        it('should reject verifyStage1Passphrase with INVALID_STAGE when currentStage is not 1', async () => {
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(
                makeStage1Session({ currentStage: 2 }) as unknown as Model.IDBCyberGameSession
            );

            await expect(Helpers.verifyStage1Passphrase('user-1', 'safe guard cyber vault')).rejects.toMatchObject({
                name: 'INVALID_STAGE',
                httpCode: 400,
            });
        });

        it('should increment totalErrors and return invalidPassphrase on wrong passphrase', async () => {
            const existing = makeStage1Session({ totalErrors: 1 });
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            const updateSpy = vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({
                ...existing,
                ...payload,
            }));

            const result = await Helpers.verifyStage1Passphrase('user-1', 'wrong password');

            expect(updateSpy).toHaveBeenCalledWith('sess-1', { totalErrors: 2 });
            expect(result.valid).toBe(false);
            expect(result.feedbackKey).toBe('cyberGame.stage1.feedback.invalidPassphrase');
            expect(result.mfaSetup).toBeUndefined();
            expect(result.session.totalErrors).toBe(2);
            expect(result.session).not.toHaveProperty('totpSecret');
        });

        it('should accept normalized passphrase, generate Base32 secret and return mfaSetup', async () => {
            const existing = makeStage1Session();
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            const updateSpy = vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({
                ...existing,
                ...payload,
            }));

            const result = await Helpers.verifyStage1Passphrase('user-1', '  Safe-Guard_Cyber   VAULT  ');

            expect(updateSpy).toHaveBeenCalledWith(
                'sess-1',
                expect.objectContaining({
                    stage1PasswordSolved: true,
                    totpSecret: expect.stringMatching(/^[A-Z2-7]{32}$/),
                })
            );
            expect(result.valid).toBe(true);
            expect(result.feedbackKey).toBe('cyberGame.stage1.feedback.passphraseAccepted');
            expect(result.mfaSetup).toBeDefined();
            expect(result.mfaSetup?.qrDataUrl).toMatch(/^data:image\/png;base64,/);
            expect(result.session.mfaSetup).toEqual(result.mfaSetup);
            expect(result.session.stage1PasswordSolved).toBe(true);
            expect(result.session).not.toHaveProperty('totpSecret');
        });

        it('should reject verifyStage1Mfa with INVALID_STAGE when stage1PasswordSolved is false', async () => {
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(
                makeStage1Session({ stage1PasswordSolved: false, totpSecret: '' }) as unknown as Model.IDBCyberGameSession
            );

            await expect(Helpers.verifyStage1Mfa('user-1', '123456')).rejects.toMatchObject({
                name: 'INVALID_STAGE',
                httpCode: 400,
            });
        });

        it('should increment totalErrors and keep mfaSetup on invalid TOTP token', async () => {
            const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
            const existing = makeStage1Session({ stage1PasswordSolved: true, totpSecret: secret, totalErrors: 0 });
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            const updateSpy = vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({
                ...existing,
                ...payload,
            }));

            const validToken = generateTotpToken(secret);
            const wrongToken = validToken === '000000' ? '000001' : '000000';

            const result = await Helpers.verifyStage1Mfa('user-1', wrongToken);

            expect(updateSpy).toHaveBeenCalledWith('sess-1', { totalErrors: 1 });
            expect(result.valid).toBe(false);
            expect(result.feedbackKey).toBe('cyberGame.stage1.feedback.invalidMfa');
            expect(result.session.totalErrors).toBe(1);
            expect(result.session.mfaSetup?.manualSecret).toBe(secret);
            expect(result.session).not.toHaveProperty('totpSecret');
        });

        it('should advance to stage 2 (10:15) and omit mfaSetup on valid TOTP token', async () => {
            const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
            const existing = makeStage1Session({ stage1PasswordSolved: true, totpSecret: secret });
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            const updateSpy = vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({
                ...existing,
                ...payload,
            }));

            const validToken = generateTotpToken(secret);
            const result = await Helpers.verifyStage1Mfa('user-1', validToken);

            expect(updateSpy).toHaveBeenCalledWith('sess-1', {
                currentStage: 2,
                virtualTime: '10:15',
                completedStages: [1],
            });
            expect(result.valid).toBe(true);
            expect(result.feedbackKey).toBe('cyberGame.stage1.feedback.completed');
            expect(result.session.currentStage).toBe(2);
            expect(result.session.virtualTime).toBe('10:15');
            expect(result.session.completedStages).toEqual([1]);
            expect(result.session.mfaSetup).toBeUndefined();
            expect(result.session).not.toHaveProperty('totpSecret');
        });
    });

    describe('Stage 2: processStage2Action', () => {
        const makeStage2Session = (overrides: Partial<Model.ICyberGameSession> = {}): Model.ICyberGameSession => ({
            _id: 'sess-1',
            playerId: 'user-1',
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
            ...overrides,
        });

        it('should reject with INVALID_STAGE when currentStage is not 2', async () => {
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(
                makeStage2Session({ currentStage: 1 }) as unknown as Model.IDBCyberGameSession
            );

            await expect(Helpers.processStage2Action('user-1', 'BLOCK', 'eco-packag1ng.com')).rejects.toMatchObject({
                name: 'INVALID_STAGE',
                httpCode: 400,
            });
        });

        it('should increment totalErrors and return paidScammer when action is PAY', async () => {
            const existing = makeStage2Session();
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({ ...existing, ...payload }));

            const result = await Helpers.processStage2Action('user-1', 'PAY');

            expect(result.valid).toBe(false);
            expect(result.feedbackKey).toBe('cyberGame.stage2.feedback.paidScammer');
            expect(result.session.totalErrors).toBe(1);
        });

        it('should increment totalErrors and return blockedLegitDomain when blocking eco-packaging.com', async () => {
            const existing = makeStage2Session();
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({ ...existing, ...payload }));

            const result = await Helpers.processStage2Action('user-1', 'BLOCK', 'https://eco-packaging.com/invoice');

            expect(result.valid).toBe(false);
            expect(result.feedbackKey).toBe('cyberGame.stage2.feedback.blockedLegitDomain');
            expect(result.session.totalErrors).toBe(1);
        });

        it('should increment totalErrors and return invalidDomain when blocking unrelated domain', async () => {
            const existing = makeStage2Session();
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({ ...existing, ...payload }));

            const result = await Helpers.processStage2Action('user-1', 'BLOCK', 'unknown-vendor.org');

            expect(result.valid).toBe(false);
            expect(result.feedbackKey).toBe('cyberGame.stage2.feedback.invalidDomain');
            expect(result.session.totalErrors).toBe(1);
        });

        it('should advance to stage 3 (11:45) when blocking typosquatted eco-packag1ng.com', async () => {
            const existing = makeStage2Session();
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            const updateSpy = vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({
                ...existing,
                ...payload,
            }));

            const result = await Helpers.processStage2Action('user-1', 'BLOCK', 'mailto:billing@eco-packag1ng.com');

            expect(updateSpy).toHaveBeenCalledWith('sess-1', {
                currentStage: 3,
                virtualTime: '11:45',
                completedStages: [1, 2],
            });
            expect(result.valid).toBe(true);
            expect(result.feedbackKey).toBe('cyberGame.stage2.feedback.completed');
            expect(result.session.currentStage).toBe(3);
            expect(result.session.virtualTime).toBe('11:45');
            expect(result.session.completedStages).toEqual([1, 2]);
        });
    });

    describe('Stage 3: processStage3Correction', () => {
        const makeStage3Session = (overrides: Partial<Model.ICyberGameSession> = {}): Model.ICyberGameSession => ({
            _id: 'sess-1',
            playerId: 'user-1',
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
            ...overrides,
        });

        it('should reject with INVALID_STAGE when currentStage is not 3', async () => {
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(
                makeStage3Session({ currentStage: 2 }) as unknown as Model.IDBCyberGameSession
            );

            await expect(
                Helpers.processStage3Correction('user-1', {
                    crapViolations: ['authority', 'currency'],
                    originalYear: 2015,
                    statementId: 'factual_correction_2015',
                })
            ).rejects.toMatchObject({
                name: 'INVALID_STAGE',
                httpCode: 400,
            });
        });

        it('should fail with invalidCrap when authority or currency is missing', async () => {
            const existing = makeStage3Session();
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({ ...existing, ...payload }));

            const result = await Helpers.processStage3Correction('user-1', {
                crapViolations: ['authority'],
                originalYear: 2015,
                statementId: 'factual_correction_2015',
            });

            expect(result.valid).toBe(false);
            expect(result.feedbackKey).toBe('cyberGame.stage3.feedback.invalidCrap');
            expect(result.session.totalErrors).toBe(1);
        });

        it('should fail with invalidYear when originalYear is not 2015', async () => {
            const existing = makeStage3Session();
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({ ...existing, ...payload }));

            const result = await Helpers.processStage3Correction('user-1', {
                crapViolations: ['authority', 'currency'],
                originalYear: 2024,
                statementId: 'factual_correction_2015',
            });

            expect(result.valid).toBe(false);
            expect(result.feedbackKey).toBe('cyberGame.stage3.feedback.invalidYear');
            expect(result.session.totalErrors).toBe(1);
        });

        it('should fail with invalidStatement when statementId is wrong', async () => {
            const existing = makeStage3Session();
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({ ...existing, ...payload }));

            const result = await Helpers.processStage3Correction('user-1', {
                crapViolations: ['authority', 'currency'],
                originalYear: 2015,
                statementId: 'deny_everything',
            });

            expect(result.valid).toBe(false);
            expect(result.feedbackKey).toBe('cyberGame.stage3.feedback.invalidStatement');
            expect(result.session.totalErrors).toBe(1);
        });

        it('should advance to stage 4 (13:30) when CRAP, year 2015, and statementId are valid', async () => {
            const existing = makeStage3Session();
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            const updateSpy = vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({
                ...existing,
                ...payload,
            }));

            const result = await Helpers.processStage3Correction('user-1', {
                crapViolations: ['Authority', 'Currency'],
                originalYear: 2015,
                statementId: 'factual_correction_2015',
            });

            expect(updateSpy).toHaveBeenCalledWith('sess-1', {
                currentStage: 4,
                virtualTime: '13:30',
                completedStages: [1, 2, 3],
            });
            expect(result.valid).toBe(true);
            expect(result.feedbackKey).toBe('cyberGame.stage3.feedback.completed');
            expect(result.session.currentStage).toBe(4);
            expect(result.session.virtualTime).toBe('13:30');
            expect(result.session.completedStages).toEqual([1, 2, 3]);
        });
    });

    describe('Stage 4: processStage4Report', () => {
        const makeStage4Session = (overrides: Partial<Model.ICyberGameSession> = {}): Model.ICyberGameSession => ({
            _id: 'sess-1',
            playerId: 'user-1',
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
            ...overrides,
        });

        it('should reject with INVALID_STAGE when currentStage is not 4', async () => {
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(
                makeStage4Session({ currentStage: 3 }) as unknown as Model.IDBCyberGameSession
            );

            await expect(
                Helpers.processStage4Report('user-1', {
                    category: 'exclusion',
                    fakeHandle: '@art_dirrector',
                })
            ).rejects.toMatchObject({
                name: 'INVALID_STAGE',
                httpCode: 400,
            });
        });

        it('should fail with invalidCategory when category is not exclusion', async () => {
            const existing = makeStage4Session();
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({ ...existing, ...payload }));

            const result = await Helpers.processStage4Report('user-1', {
                category: 'spam',
                fakeHandle: '@art_dirrector',
            });

            expect(result.valid).toBe(false);
            expect(result.feedbackKey).toBe('cyberGame.stage4.feedback.invalidCategory');
            expect(result.session.totalErrors).toBe(1);
        });

        it('should fail with realDirectorHandle when reporting @Art_Director', async () => {
            const existing = makeStage4Session();
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({ ...existing, ...payload }));

            const result = await Helpers.processStage4Report('user-1', {
                category: 'Exclusion',
                fakeHandle: '@Art_Director',
            });

            expect(result.valid).toBe(false);
            expect(result.feedbackKey).toBe('cyberGame.stage4.feedback.realDirectorHandle');
            expect(result.session.totalErrors).toBe(1);
        });

        it('should fail with invalidHandle when reporting unrelated handle', async () => {
            const existing = makeStage4Session();
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({ ...existing, ...payload }));

            const result = await Helpers.processStage4Report('user-1', {
                category: 'exclusion',
                fakeHandle: 'someone_else',
            });

            expect(result.valid).toBe(false);
            expect(result.feedbackKey).toBe('cyberGame.stage4.feedback.invalidHandle');
            expect(result.session.totalErrors).toBe(1);
        });

        it('should advance to stage 5 (15:00) on valid Exclusion + @Art_Dirrector', async () => {
            const existing = makeStage4Session();
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            const updateSpy = vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({
                ...existing,
                ...payload,
            }));

            const result = await Helpers.processStage4Report('user-1', {
                category: 'Exclusion',
                fakeHandle: '  @Art_Dirrector  ',
            });

            expect(updateSpy).toHaveBeenCalledWith('sess-1', {
                currentStage: 5,
                virtualTime: '15:00',
                completedStages: [1, 2, 3, 4],
            });
            expect(result.valid).toBe(true);
            expect(result.feedbackKey).toBe('cyberGame.stage4.feedback.completed');
            expect(result.session.currentStage).toBe(5);
            expect(result.session.virtualTime).toBe('15:00');
            expect(result.session.completedStages).toEqual([1, 2, 3, 4]);
        });
    });

    describe('Stage 5: processStage5Incident', () => {
        const makeStage5Session = (overrides: Partial<Model.ICyberGameSession> = {}): Model.ICyberGameSession => ({
            _id: 'sess-1',
            playerId: 'user-1',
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
            ...overrides,
        });

        it('should reject with INVALID_STAGE when currentStage is not 5', async () => {
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(
                makeStage5Session({ currentStage: 4 }) as unknown as Model.IDBCyberGameSession
            );

            await expect(
                Helpers.processStage5Incident('user-1', {
                    tags: ['open_wifi', 'mitm', 'credential_stuffing'],
                    maliciousIp: '198.51.100.73',
                })
            ).rejects.toMatchObject({
                name: 'INVALID_STAGE',
                httpCode: 400,
            });
        });

        it('should fail with invalidTags when tags are missing or contain extra tags', async () => {
            const existing = makeStage5Session();
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({ ...existing, ...payload }));

            const tooManyResult = await Helpers.processStage5Incident('user-1', {
                tags: ['open_wifi', 'mitm', 'credential_stuffing', 'ddos'],
                maliciousIp: '198.51.100.73',
            });

            expect(tooManyResult.valid).toBe(false);
            expect(tooManyResult.feedbackKey).toBe('cyberGame.stage5.feedback.invalidTags');
            expect(tooManyResult.session.totalErrors).toBe(1);
        });

        it('should fail with whitelistedIp when blocking 192.0.2.x', async () => {
            const existing = makeStage5Session();
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({ ...existing, ...payload }));

            const result = await Helpers.processStage5Incident('user-1', {
                tags: ['Open Wi-Fi', 'MITM', 'credential-stuffing'],
                maliciousIp: '192.0.2.15',
            });

            expect(result.valid).toBe(false);
            expect(result.feedbackKey).toBe('cyberGame.stage5.feedback.whitelistedIp');
            expect(result.session.totalErrors).toBe(1);
        });

        it('should fail with invalidIp when IP is not 198.51.100.73', async () => {
            const existing = makeStage5Session();
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({ ...existing, ...payload }));

            const result = await Helpers.processStage5Incident('user-1', {
                tags: ['open_wifi', 'mitm', 'credential_stuffing'],
                maliciousIp: '203.0.113.42',
            });

            expect(result.valid).toBe(false);
            expect(result.feedbackKey).toBe('cyberGame.stage5.feedback.invalidIp');
            expect(result.session.totalErrors).toBe(1);
        });

        it('should advance to stage 6 (16:45), set stage6StartedAt and stage6RemainingSeconds > 0', async () => {
            const existing = makeStage5Session();
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            const updateSpy = vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({
                ...existing,
                ...payload,
            }));

            const result = await Helpers.processStage5Incident('user-1', {
                tags: ['Open Wi-Fi', 'MITM', 'credential stuffing'],
                maliciousIp: ' 198.51.100.73 ',
            });

            expect(updateSpy).toHaveBeenCalledWith(
                'sess-1',
                expect.objectContaining({
                    currentStage: 6,
                    virtualTime: '16:45',
                    stage6StartedAt: expect.any(Date),
                    stage6CriticalErrors: 0,
                    stage6StepProgress: 0,
                    completedStages: [1, 2, 3, 4, 5],
                })
            );
            expect(result.valid).toBe(true);
            expect(result.feedbackKey).toBe('cyberGame.stage5.feedback.completed');
            expect(result.session.currentStage).toBe(6);
            expect(result.session.virtualTime).toBe('16:45');
            expect(result.session.stage6StartedAt).not.toBeNull();
            expect(result.session.stage6RemainingSeconds).toBeGreaterThan(0);
            expect(result.session.completedStages).toEqual([1, 2, 3, 4, 5]);
        });
    });

    describe('Stage 6: processStage6Command', () => {
        const makeStage6Session = (overrides: Partial<Model.ICyberGameSession> = {}): Model.ICyberGameSession => ({
            _id: 'sess-1',
            playerId: 'user-1',
            currentStage: 6,
            completedStages: [1, 2, 3, 4, 5],
            status: 'IN_PROGRESS',
            virtualTime: '16:45',
            stage1PasswordSolved: true,
            totpSecret: 'SECRET',
            stage6StartedAt: new Date(),
            stage6CriticalErrors: 0,
            stage6StepProgress: 0,
            totalErrors: 0,
            resetCount: 0,
            startedAt: new Date('2026-01-01T09:00:00.000Z'),
            completedAt: null,
            ...overrides,
        });

        it('should reject with INVALID_STAGE when currentStage is not 6 or status is COMPLETED', async () => {
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(
                makeStage6Session({ status: 'COMPLETED' }) as unknown as Model.IDBCyberGameSession
            );

            await expect(
                Helpers.processStage6Command('user-1', { command: 'DISCONNECT_NETWORK' })
            ).rejects.toMatchObject({
                name: 'INVALID_STAGE',
                httpCode: 400,
            });
        });

        it('should trigger critical error 1 without BSOD on SCAN_AND_FIX or RESTORE_BACKUPS before DISCONNECT_NETWORK', async () => {
            const existingScareware = makeStage6Session({ stage6CriticalErrors: 0, stage6StepProgress: 0 });
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existingScareware as unknown as Model.IDBCyberGameSession);
            vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({ ...existingScareware, ...payload }));

            const scarewareResult = await Helpers.processStage6Command('user-1', { command: 'SCAN_AND_FIX' });

            expect(scarewareResult.valid).toBe(false);
            expect(scarewareResult.criticalError).toBe(true);
            expect(scarewareResult.triggeredBsod).toBe(false);
            expect(scarewareResult.feedbackKey).toBe('cyberGame.stage6.feedback.scarewareError');
            expect(scarewareResult.session.stage6CriticalErrors).toBe(1);
            expect(scarewareResult.session.totalErrors).toBe(1);

            const existingLateral = makeStage6Session({ stage6CriticalErrors: 0, stage6StepProgress: 0 });
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existingLateral as unknown as Model.IDBCyberGameSession);
            vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({ ...existingLateral, ...payload }));

            const lateralResult = await Helpers.processStage6Command('user-1', { command: 'RESTORE_BACKUPS' });

            expect(lateralResult.valid).toBe(false);
            expect(lateralResult.criticalError).toBe(true);
            expect(lateralResult.triggeredBsod).toBe(false);
            expect(lateralResult.feedbackKey).toBe('cyberGame.stage6.feedback.lateralMovementError');
            expect(lateralResult.session.stage6CriticalErrors).toBe(1);
        });

        it('should trigger BSOD and full reset to stage 1 (09:00, resetCount + 1) on 2nd critical error', async () => {
            const existing = makeStage6Session({ stage6CriticalErrors: 1, stage6StepProgress: 1, resetCount: 2 });
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            const updateSpy = vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({
                ...existing,
                ...payload,
            }));

            const result = await Helpers.processStage6Command('user-1', { command: 'PAY_RANSOM' });

            expect(updateSpy).toHaveBeenCalledWith(
                'sess-1',
                expect.objectContaining({
                    currentStage: 1,
                    virtualTime: '09:00',
                    completedStages: [],
                    status: 'IN_PROGRESS',
                    stage6CriticalErrors: 0,
                    stage6StepProgress: 0,
                    resetCount: 3,
                })
            );
            expect(result.valid).toBe(false);
            expect(result.criticalError).toBe(true);
            expect(result.triggeredBsod).toBe(true);
            expect(result.feedbackKey).toBe('cyberGame.stage6.feedback.ransomPaymentError');
            expect(result.session.currentStage).toBe(1);
            expect(result.session.virtualTime).toBe('09:00');
            expect(result.session.resetCount).toBe(3);
        });

        it('should trigger BSOD and reset to stage 1 when 5-minute timer expires (> 300s)', async () => {
            vi.useFakeTimers();
            const start = new Date('2026-01-01T16:45:00.000Z');
            vi.setSystemTime(new Date(start.getTime() + 301 * 1000));

            const existing = makeStage6Session({ stage6StartedAt: start, resetCount: 0 });
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => ({ ...existing, ...payload }));

            const result = await Helpers.processStage6Command('user-1', { command: 'DISCONNECT_NETWORK' });

            expect(result.valid).toBe(false);
            expect(result.criticalError).toBe(true);
            expect(result.triggeredBsod).toBe(true);
            expect(result.feedbackKey).toBe('cyberGame.stage6.feedback.timeoutBsod');
            expect(result.session.currentStage).toBe(1);
            expect(result.session.virtualTime).toBe('09:00');
            expect(result.session.resetCount).toBe(1);
        });

        it('should return incompleteCertReport without incrementing criticalErrors when certReport is incomplete', async () => {
            const existing = makeStage6Session({ stage6StepProgress: 3, stage6CriticalErrors: 1, totalErrors: 2 });
            vi.spyOn(DB.Find, 'byIndex').mockResolvedValueOnce(existing as unknown as Model.IDBCyberGameSession);
            const updateSpy = vi.spyOn(DB, 'update');

            const result = await Helpers.processStage6Command('user-1', {
                command: 'SEND_CERT_REPORT',
                certReport: {
                    summary: 'short',
                    affectedAsset: 'PC',
                    actionsTaken: [],
                },
            });

            expect(updateSpy).not.toHaveBeenCalled();
            expect(result.valid).toBe(false);
            expect(result.criticalError).toBe(false);
            expect(result.triggeredBsod).toBe(false);
            expect(result.feedbackKey).toBe('cyberGame.stage6.feedback.incompleteCertReport');
            expect(result.session.stage6CriticalErrors).toBe(1);
            expect(result.session.totalErrors).toBe(2);
        });

        it('should complete the game (17:00, COMPLETED, [1..6]) after all 4 steps and valid CERT report', async () => {
            let currentSession = makeStage6Session({ stage6StepProgress: 0 });

            vi.spyOn(DB.Find, 'byIndex').mockImplementation(
                async () => currentSession as unknown as Model.IDBCyberGameSession
            );
            vi.spyOn(DB, 'update').mockImplementation(async (_id, payload) => {
                currentSession = { ...currentSession, ...payload };
                return currentSession;
            });

            const step1 = await Helpers.processStage6Command('user-1', { command: 'DISCONNECT_NETWORK' });
            expect(step1.valid).toBe(true);
            expect(step1.feedbackKey).toBe('cyberGame.stage6.feedback.step1Complete');
            expect(step1.session.stage6StepProgress).toBe(1);

            const step2 = await Helpers.processStage6Command('user-1', { command: 'FORCE_QUIT' });
            expect(step2.valid).toBe(true);
            expect(step2.feedbackKey).toBe('cyberGame.stage6.feedback.step2Complete');
            expect(step2.session.stage6StepProgress).toBe(2);

            const step3 = await Helpers.processStage6Command('user-1', { command: 'RESTORE_BACKUPS' });
            expect(step3.valid).toBe(true);
            expect(step3.feedbackKey).toBe('cyberGame.stage6.feedback.step3Complete');
            expect(step3.session.stage6StepProgress).toBe(3);

            const step4 = await Helpers.processStage6Command('user-1', {
                command: 'SEND_CERT_REPORT',
                certReport: {
                    summary: 'Isolated workstation from network, terminated ransomware process, restored clean backup.',
                    affectedAsset: 'Workstation-HR-04',
                    actionsTaken: ['DISCONNECT_NETWORK', 'FORCE_QUIT', 'RESTORE_BACKUPS'],
                },
            });

            expect(step4.valid).toBe(true);
            expect(step4.criticalError).toBe(false);
            expect(step4.triggeredBsod).toBe(false);
            expect(step4.feedbackKey).toBe('cyberGame.stage6.feedback.completed');
            expect(step4.session.status).toBe('COMPLETED');
            expect(step4.session.virtualTime).toBe('17:00');
            expect(step4.session.stage6StepProgress).toBe(4);
            expect(step4.session.completedStages).toEqual([1, 2, 3, 4, 5, 6]);
            expect(step4.session.completedAt).not.toBeNull();
        });
    });
});
