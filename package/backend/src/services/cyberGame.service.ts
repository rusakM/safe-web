import * as crypto from 'crypto';
import jwt from 'jsonwebtoken';

import { dbConnector } from '../core';
import { ConstantsEnv } from '../core/constants';
import {
    STAGE_1_PASSPHRASE_NORMALIZED,
    STAGE_2_FAKE_DOMAIN,
    STAGE_2_LEGIT_DOMAIN,
    STAGE_3_CORRECT_STATEMENT_ID,
    STAGE_3_ORIGINAL_YEAR,
    STAGE_3_REQUIRED_CRAP,
    STAGE_4_CATEGORY,
    STAGE_4_FAKE_HANDLE,
    STAGE_4_REAL_HANDLE,
    STAGE_5_MALICIOUS_IP,
    STAGE_5_REQUIRED_TAGS,
    STAGE_5_WHITELIST_PREFIX,
    STAGE_6_COMMAND_SEQUENCE,
    normalizeAttackTag,
    normalizeDomain,
    normalizeHandle,
    normalizePassphrase,
} from '../core/constants/cyberGameSolutions';
import * as ErrorsAdapter from '../core/errorAdapter';
import { generateBase32Secret, generateMfaSetup, verifyTotpToken } from '../helpers/totp';
import * as model from '../models/CyberGameSession';
import {
    CYBER_GAME_COMPLETED_TIME,
    CYBER_GAME_STAGE_6_DURATION_SECONDS,
    CYBER_GAME_STAGE_6_MAX_CRITICAL_ERRORS,
    CYBER_GAME_STAGE_TIMES,
    ICyberGameAccessStatus,
    ICyberGameSessionState,
    IStage1PassphraseResponse,
    IStage3CorrectionRequest,
    IStage4ReportRequest,
    IStage5IncidentRequest,
    IStage6CommandRequest,
    IStage6CommandResponse,
    IStageActionResponse,
    TCyberGameStage,
    TStage2Action,
    TStage6Command,
} from '../shared/cyber-game.contract';
import { Logger } from './logger.service';

export import Model = model;

const logger = new Logger('/services/cyberGame.service');

const CYBER_GAME_TOKEN_SCOPE = 'cyber-game-access';

interface ICyberGameTokenPayload extends jwt.JwtPayload {
    id?: string;
    scope?: string;
}

class dbConnectorCyberGameSession extends dbConnector<Model.IDBCyberGameSession, Model.ICyberGameSession, Model.TIndexes> {
    constructor() {
        super(Model.CyberGameSession);
    }
}

export const DB = new dbConnectorCyberGameSession();

function getJwtSecret(): string {
    return ConstantsEnv.Main.JWT_SECRET || process.env.JWT_SECRET || 'cyber-game-fallback-secret';
}

export namespace Helpers {
    export function isAccessGateEnabled(): boolean {
        const envVal = process.env.CYBER_GAME_ACCESS_GATE_ENABLED;
        if (envVal !== undefined) {
            return envVal.toLowerCase() !== 'false';
        }
        return ConstantsEnv.CyberGame.ACCESS_GATE_ENABLED;
    }

    export function isMenuButtonVisible(): boolean {
        const envVal = process.env.CYBER_GAME_SHOW_MENU_BUTTON;
        if (envVal !== undefined) {
            return envVal.toLowerCase() !== 'false';
        }
        return ConstantsEnv.CyberGame.SHOW_MENU_BUTTON;
    }

    export function getAccessCode(): string {
        return process.env.CYBER_GAME_ACCESS_CODE || ConstantsEnv.CyberGame.ACCESS_CODE;
    }

    export function verifyAccessCode(inputCode: string): boolean {
        if (typeof inputCode !== 'string') return false;
        const expectedCode = getAccessCode();
        const inputBuffer = Buffer.from(inputCode, 'utf8');
        const expectedBuffer = Buffer.from(expectedCode, 'utf8');

        if (inputBuffer.length !== expectedBuffer.length || inputBuffer.length === 0) {
            return false;
        }

        return crypto.timingSafeEqual(inputBuffer, expectedBuffer);
    }

    export function generateAccessToken(userId: string): string {
        return jwt.sign({ id: userId, scope: CYBER_GAME_TOKEN_SCOPE }, getJwtSecret(), { expiresIn: '12h' });
    }

    export function verifyAccessToken(token: string | undefined, expectedUserId: string): boolean {
        if (!token || !expectedUserId) return false;

        try {
            const decoded = jwt.verify(token, getJwtSecret());
            if (typeof decoded !== 'object' || decoded === null) return false;

            const payload = decoded as ICyberGameTokenPayload;
            return (
                payload.scope === CYBER_GAME_TOKEN_SCOPE &&
                Boolean(payload.id) &&
                String(payload.id) === String(expectedUserId)
            );
        } catch {
            return false;
        }
    }

    export function getAccessStatus(userId: string, token?: string): ICyberGameAccessStatus {
        const menuVisible = isMenuButtonVisible();
        if (!isAccessGateEnabled()) {
            return {
                gateEnabled: false,
                menuVisible,
                granted: true,
            };
        }

        return {
            gateEnabled: true,
            menuVisible,
            granted: verifyAccessToken(token, userId),
        };
    }

    function getStage6RemainingSeconds(stage6StartedAt: Date | null | undefined): number | null {
        if (!stage6StartedAt) {
            return null;
        }
        const startMs = new Date(stage6StartedAt).getTime();
        if (Number.isNaN(startMs)) {
            return null;
        }
        return Math.max(
            0,
            CYBER_GAME_STAGE_6_DURATION_SECONDS - Math.floor((Date.now() - startMs) / 1000)
        );
    }

    export function serializeSession(session: Model.ICyberGameSession): ICyberGameSessionState {
        const currentStage: TCyberGameStage = (session.currentStage ?? 1) as TCyberGameStage;
        const stage6StartedAtIso = session.stage6StartedAt ? new Date(session.stage6StartedAt).toISOString() : null;
        const stage6RemainingSeconds = currentStage === 6 ? getStage6RemainingSeconds(session.stage6StartedAt) : null;

        return {
            currentStage,
            completedStages: [...(session.completedStages ?? [])],
            status: session.status ?? 'IN_PROGRESS',
            virtualTime: session.virtualTime ?? CYBER_GAME_STAGE_TIMES[1],
            stage1PasswordSolved: Boolean(session.stage1PasswordSolved),
            stage6StartedAt: stage6StartedAtIso,
            stage6RemainingSeconds,
            stage6CriticalErrors: session.stage6CriticalErrors ?? 0,
            stage6StepProgress: session.stage6StepProgress ?? 0,
            totalErrors: session.totalErrors ?? 0,
            resetCount: session.resetCount ?? 0,
            startedAt: session.startedAt ? new Date(session.startedAt).toISOString() : new Date().toISOString(),
            completedAt: session.completedAt ? new Date(session.completedAt).toISOString() : null,
        };
    }

    function addCompletedStage(existing: TCyberGameStage[] | undefined, stage: TCyberGameStage): TCyberGameStage[] {
        const current = existing ?? [];
        return current.includes(stage) ? [...current] : [...current, stage];
    }

    async function getOwnedSession(playerId: string): Promise<Model.ICyberGameSession> {
        const existing = await DB.Find.byIndex('playerId', playerId, 1);
        if (!existing || String(existing.playerId) !== String(playerId)) {
            throw ErrorsAdapter.CyberGame.createError(ErrorsAdapter.CyberGame.ErrorsEnum.SESSION_NOT_FOUND);
        }
        return existing;
    }

    async function incrementSessionErrors(session: Model.ICyberGameSession): Promise<Model.ICyberGameSession> {
        const updated = await DB.update(session._id, {
            totalErrors: (session.totalErrors ?? 0) + 1,
        });
        if (!updated) {
            throw ErrorsAdapter.Core.createError(ErrorsAdapter.Core.ErrorsEnum.UNEXPECTED_ERROR);
        }
        return updated;
    }

    async function resetSessionToStage1(existing: Model.ICyberGameSession): Promise<ICyberGameSessionState> {
        const updated = await DB.update(existing._id, {
            currentStage: 1,
            completedStages: [],
            status: 'IN_PROGRESS',
            virtualTime: CYBER_GAME_STAGE_TIMES[1],
            stage1PasswordSolved: false,
            totpSecret: '',
            stage6StartedAt: null,
            stage6CriticalErrors: 0,
            stage6StepProgress: 0,
            totalErrors: 0,
            resetCount: (existing.resetCount ?? 0) + 1,
            startedAt: new Date(),
            completedAt: null,
        });

        if (!updated) {
            throw ErrorsAdapter.Core.createError(ErrorsAdapter.Core.ErrorsEnum.UNEXPECTED_ERROR);
        }

        return serializeSession(updated);
    }

    export async function getOrCreateSession(playerId: string): Promise<ICyberGameSessionState> {
        try {
            const existing = await DB.Find.byIndex('playerId', playerId, 1);
            if (existing) {
                if (String(existing.playerId) !== String(playerId)) {
                    throw ErrorsAdapter.CyberGame.createError(ErrorsAdapter.CyberGame.ErrorsEnum.SESSION_NOT_FOUND);
                }

                let session = existing;
                if ((session.currentStage ?? 1) === 6 && session.status === 'IN_PROGRESS' && !session.stage6StartedAt) {
                    const updated = await DB.update(session._id, {
                        stage6StartedAt: new Date(),
                    });
                    if (!updated) {
                        throw ErrorsAdapter.Core.createError(ErrorsAdapter.Core.ErrorsEnum.UNEXPECTED_ERROR);
                    }
                    session = updated;
                }

                const serialized = serializeSession(session);
                if ((session.currentStage ?? 1) === 1 && session.stage1PasswordSolved && session.totpSecret) {
                    const mfaSetup = await generateMfaSetup(session.totpSecret);
                    return { ...serialized, mfaSetup };
                }
                return serialized;
            }

            const now = new Date();
            let created = await DB.create({
                playerId,
                currentStage: 1,
                completedStages: [],
                status: 'IN_PROGRESS',
                virtualTime: CYBER_GAME_STAGE_TIMES[1],
                stage1PasswordSolved: false,
                totpSecret: '',
                stage6StartedAt: null,
                stage6CriticalErrors: 0,
                stage6StepProgress: 0,
                totalErrors: 0,
                resetCount: 0,
                startedAt: now,
                completedAt: null,
            });

            if (!created) {
                created = await DB.Find.byIndex('playerId', playerId, 1);
            }
            if (!created) {
                throw ErrorsAdapter.Core.createError(ErrorsAdapter.Core.ErrorsEnum.UNEXPECTED_ERROR);
            }

            return serializeSession(created);
        } catch (error) {
            logger.error('Unable to get or create cyber game session', error);
            throw error;
        }
    }

    export async function resetSession(playerId: string): Promise<ICyberGameSessionState> {
        try {
            const existing = await DB.Find.byIndex('playerId', playerId, 1);
            if (!existing) {
                return await getOrCreateSession(playerId);
            }

            if (String(existing.playerId) !== String(playerId)) {
                throw ErrorsAdapter.CyberGame.createError(ErrorsAdapter.CyberGame.ErrorsEnum.SESSION_NOT_FOUND);
            }

            return await resetSessionToStage1(existing);
        } catch (error) {
            logger.error('Unable to reset cyber game session', error);
            throw error;
        }
    }

    export async function verifyStage1Passphrase(playerId: string, passphrase: string): Promise<IStage1PassphraseResponse> {
        try {
            const session = await getOwnedSession(playerId);
            if ((session.currentStage ?? 1) !== 1) {
                throw ErrorsAdapter.CyberGame.createError(ErrorsAdapter.CyberGame.ErrorsEnum.INVALID_STAGE);
            }

            if (normalizePassphrase(passphrase) !== STAGE_1_PASSPHRASE_NORMALIZED) {
                const updated = await incrementSessionErrors(session);
                return {
                    valid: false,
                    feedbackKey: 'cyberGame.stage1.feedback.invalidPassphrase',
                    session: serializeSession(updated),
                };
            }

            const totpSecret = session.totpSecret || generateBase32Secret();
            const updated = await DB.update(session._id, {
                stage1PasswordSolved: true,
                totpSecret,
            });
            if (!updated) {
                throw ErrorsAdapter.Core.createError(ErrorsAdapter.Core.ErrorsEnum.UNEXPECTED_ERROR);
            }

            const mfaSetup = await generateMfaSetup(totpSecret);
            const serialized = serializeSession(updated);

            return {
                valid: true,
                feedbackKey: 'cyberGame.stage1.feedback.passphraseAccepted',
                mfaSetup,
                session: {
                    ...serialized,
                    mfaSetup,
                },
            };
        } catch (error) {
            logger.error('Unable to verify stage 1 passphrase', error);
            throw error;
        }
    }

    export async function verifyStage1Mfa(playerId: string, token: string): Promise<IStageActionResponse> {
        try {
            const session = await getOwnedSession(playerId);
            if ((session.currentStage ?? 1) !== 1 || !session.stage1PasswordSolved || !session.totpSecret) {
                throw ErrorsAdapter.CyberGame.createError(ErrorsAdapter.CyberGame.ErrorsEnum.INVALID_STAGE);
            }

            if (!verifyTotpToken(session.totpSecret, token)) {
                const updated = await incrementSessionErrors(session);
                const mfaSetup = await generateMfaSetup(session.totpSecret);
                const serialized = serializeSession(updated);
                return {
                    valid: false,
                    feedbackKey: 'cyberGame.stage1.feedback.invalidMfa',
                    session: {
                        ...serialized,
                        mfaSetup,
                    },
                };
            }

            const updated = await DB.update(session._id, {
                currentStage: 2,
                virtualTime: CYBER_GAME_STAGE_TIMES[2],
                completedStages: addCompletedStage(session.completedStages, 1),
            });
            if (!updated) {
                throw ErrorsAdapter.Core.createError(ErrorsAdapter.Core.ErrorsEnum.UNEXPECTED_ERROR);
            }

            return {
                valid: true,
                feedbackKey: 'cyberGame.stage1.feedback.completed',
                session: serializeSession(updated),
            };
        } catch (error) {
            logger.error('Unable to verify stage 1 MFA', error);
            throw error;
        }
    }

    export async function processStage2Action(
        playerId: string,
        action: TStage2Action,
        domain?: string
    ): Promise<IStageActionResponse> {
        try {
            const session = await getOwnedSession(playerId);
            if ((session.currentStage ?? 1) !== 2) {
                throw ErrorsAdapter.CyberGame.createError(ErrorsAdapter.CyberGame.ErrorsEnum.INVALID_STAGE);
            }

            if (action === 'PAY') {
                const updated = await incrementSessionErrors(session);
                return {
                    valid: false,
                    feedbackKey: 'cyberGame.stage2.feedback.paidScammer',
                    session: serializeSession(updated),
                };
            }

            const normalizedDomain = normalizeDomain(domain ?? '');
            if (normalizedDomain === STAGE_2_LEGIT_DOMAIN) {
                const updated = await incrementSessionErrors(session);
                return {
                    valid: false,
                    feedbackKey: 'cyberGame.stage2.feedback.blockedLegitDomain',
                    session: serializeSession(updated),
                };
            }

            if (normalizedDomain !== STAGE_2_FAKE_DOMAIN) {
                const updated = await incrementSessionErrors(session);
                return {
                    valid: false,
                    feedbackKey: 'cyberGame.stage2.feedback.invalidDomain',
                    session: serializeSession(updated),
                };
            }

            const updated = await DB.update(session._id, {
                currentStage: 3,
                virtualTime: CYBER_GAME_STAGE_TIMES[3],
                completedStages: addCompletedStage(session.completedStages, 2),
            });
            if (!updated) {
                throw ErrorsAdapter.Core.createError(ErrorsAdapter.Core.ErrorsEnum.UNEXPECTED_ERROR);
            }

            return {
                valid: true,
                feedbackKey: 'cyberGame.stage2.feedback.completed',
                session: serializeSession(updated),
            };
        } catch (error) {
            logger.error('Unable to process stage 2 action', error);
            throw error;
        }
    }

    export async function processStage3Correction(
        playerId: string,
        payload: IStage3CorrectionRequest
    ): Promise<IStageActionResponse> {
        try {
            const session = await getOwnedSession(playerId);
            if ((session.currentStage ?? 1) !== 3) {
                throw ErrorsAdapter.CyberGame.createError(ErrorsAdapter.CyberGame.ErrorsEnum.INVALID_STAGE);
            }

            const normalizedCrap = payload.crapViolations.map((item) => item.trim().toLowerCase());
            const hasRequiredCrap = STAGE_3_REQUIRED_CRAP.every((requiredItem) => normalizedCrap.includes(requiredItem));

            if (!hasRequiredCrap) {
                const updated = await incrementSessionErrors(session);
                return {
                    valid: false,
                    feedbackKey: 'cyberGame.stage3.feedback.invalidCrap',
                    session: serializeSession(updated),
                };
            }

            if (payload.originalYear !== STAGE_3_ORIGINAL_YEAR) {
                const updated = await incrementSessionErrors(session);
                return {
                    valid: false,
                    feedbackKey: 'cyberGame.stage3.feedback.invalidYear',
                    session: serializeSession(updated),
                };
            }

            if (payload.statementId !== STAGE_3_CORRECT_STATEMENT_ID) {
                const updated = await incrementSessionErrors(session);
                return {
                    valid: false,
                    feedbackKey: 'cyberGame.stage3.feedback.invalidStatement',
                    session: serializeSession(updated),
                };
            }

            const updated = await DB.update(session._id, {
                currentStage: 4,
                virtualTime: CYBER_GAME_STAGE_TIMES[4],
                completedStages: addCompletedStage(session.completedStages, 3),
            });
            if (!updated) {
                throw ErrorsAdapter.Core.createError(ErrorsAdapter.Core.ErrorsEnum.UNEXPECTED_ERROR);
            }

            return {
                valid: true,
                feedbackKey: 'cyberGame.stage3.feedback.completed',
                session: serializeSession(updated),
            };
        } catch (error) {
            logger.error('Unable to process stage 3 correction', error);
            throw error;
        }
    }

    export async function processStage4Report(
        playerId: string,
        payload: IStage4ReportRequest
    ): Promise<IStageActionResponse> {
        try {
            const session = await getOwnedSession(playerId);
            if ((session.currentStage ?? 1) !== 4) {
                throw ErrorsAdapter.CyberGame.createError(ErrorsAdapter.CyberGame.ErrorsEnum.INVALID_STAGE);
            }

            if (payload.category.trim().toLowerCase() !== STAGE_4_CATEGORY) {
                const updated = await incrementSessionErrors(session);
                return {
                    valid: false,
                    feedbackKey: 'cyberGame.stage4.feedback.invalidCategory',
                    session: serializeSession(updated),
                };
            }

            const normalizedHandle = normalizeHandle(payload.fakeHandle);
            if (normalizedHandle === STAGE_4_REAL_HANDLE) {
                const updated = await incrementSessionErrors(session);
                return {
                    valid: false,
                    feedbackKey: 'cyberGame.stage4.feedback.realDirectorHandle',
                    session: serializeSession(updated),
                };
            }

            if (normalizedHandle !== STAGE_4_FAKE_HANDLE) {
                const updated = await incrementSessionErrors(session);
                return {
                    valid: false,
                    feedbackKey: 'cyberGame.stage4.feedback.invalidHandle',
                    session: serializeSession(updated),
                };
            }

            const updated = await DB.update(session._id, {
                currentStage: 5,
                virtualTime: CYBER_GAME_STAGE_TIMES[5],
                completedStages: addCompletedStage(session.completedStages, 4),
            });
            if (!updated) {
                throw ErrorsAdapter.Core.createError(ErrorsAdapter.Core.ErrorsEnum.UNEXPECTED_ERROR);
            }

            return {
                valid: true,
                feedbackKey: 'cyberGame.stage4.feedback.completed',
                session: serializeSession(updated),
            };
        } catch (error) {
            logger.error('Unable to process stage 4 report', error);
            throw error;
        }
    }

    export async function processStage5Incident(
        playerId: string,
        payload: IStage5IncidentRequest
    ): Promise<IStageActionResponse> {
        try {
            const session = await getOwnedSession(playerId);
            if ((session.currentStage ?? 1) !== 5) {
                throw ErrorsAdapter.CyberGame.createError(ErrorsAdapter.CyberGame.ErrorsEnum.INVALID_STAGE);
            }

            const normalizedTags = new Set(payload.tags.map((tag) => normalizeAttackTag(tag)));
            const hasExactRequiredTags =
                normalizedTags.size === STAGE_5_REQUIRED_TAGS.length &&
                STAGE_5_REQUIRED_TAGS.every((requiredTag) => normalizedTags.has(requiredTag));

            if (!hasExactRequiredTags) {
                const updated = await incrementSessionErrors(session);
                return {
                    valid: false,
                    feedbackKey: 'cyberGame.stage5.feedback.invalidTags',
                    session: serializeSession(updated),
                };
            }

            const ip = payload.maliciousIp.trim();
            if (ip.startsWith(STAGE_5_WHITELIST_PREFIX)) {
                const updated = await incrementSessionErrors(session);
                return {
                    valid: false,
                    feedbackKey: 'cyberGame.stage5.feedback.whitelistedIp',
                    session: serializeSession(updated),
                };
            }

            if (ip !== STAGE_5_MALICIOUS_IP) {
                const updated = await incrementSessionErrors(session);
                return {
                    valid: false,
                    feedbackKey: 'cyberGame.stage5.feedback.invalidIp',
                    session: serializeSession(updated),
                };
            }

            const updated = await DB.update(session._id, {
                currentStage: 6,
                virtualTime: CYBER_GAME_STAGE_TIMES[6],
                stage6StartedAt: new Date(),
                stage6CriticalErrors: 0,
                stage6StepProgress: 0,
                completedStages: addCompletedStage(session.completedStages, 5),
            });
            if (!updated) {
                throw ErrorsAdapter.Core.createError(ErrorsAdapter.Core.ErrorsEnum.UNEXPECTED_ERROR);
            }

            return {
                valid: true,
                feedbackKey: 'cyberGame.stage5.feedback.completed',
                session: serializeSession(updated),
            };
        } catch (error) {
            logger.error('Unable to process stage 5 incident', error);
            throw error;
        }
    }

    function getStage6CriticalErrorFeedbackKey(command: TStage6Command, stepIndex: number): string {
        if (command === 'SCAN_AND_FIX') {
            return 'cyberGame.stage6.feedback.scarewareError';
        }
        if (command === 'PAY_RANSOM') {
            return 'cyberGame.stage6.feedback.ransomPaymentError';
        }
        if (command === 'RESTORE_BACKUPS' && stepIndex === 0) {
            return 'cyberGame.stage6.feedback.lateralMovementError';
        }
        return 'cyberGame.stage6.feedback.wrongCommandError';
    }

    function isCompleteCertReport(certReport: IStage6CommandRequest['certReport']): boolean {
        if (!certReport) {
            return false;
        }
        const summary = typeof certReport.summary === 'string' ? certReport.summary.trim() : '';
        const affectedAsset = typeof certReport.affectedAsset === 'string' ? certReport.affectedAsset.trim() : '';
        const actionsTaken = Array.isArray(certReport.actionsTaken)
            ? certReport.actionsTaken.filter((item) => typeof item === 'string' && item.trim().length > 0)
            : [];

        return summary.length >= 10 && affectedAsset.length >= 2 && actionsTaken.length >= 1;
    }

    export async function processStage6Command(
        playerId: string,
        payload: IStage6CommandRequest
    ): Promise<IStage6CommandResponse> {
        try {
            const session = await getOwnedSession(playerId);
            if ((session.currentStage ?? 1) !== 6 || session.status !== 'IN_PROGRESS') {
                throw ErrorsAdapter.CyberGame.createError(ErrorsAdapter.CyberGame.ErrorsEnum.INVALID_STAGE);
            }

            const remainingSeconds = getStage6RemainingSeconds(session.stage6StartedAt);
            if (remainingSeconds !== null && remainingSeconds <= 0) {
                const resetState = await resetSessionToStage1(session);
                return {
                    valid: false,
                    criticalError: true,
                    triggeredBsod: true,
                    feedbackKey: 'cyberGame.stage6.feedback.timeoutBsod',
                    session: resetState,
                };
            }

            const stepIndex = session.stage6StepProgress ?? 0;
            const expectedCommand = STAGE_6_COMMAND_SEQUENCE[stepIndex];

            if (payload.command === expectedCommand) {
                if (stepIndex < 3) {
                    const updated = await DB.update(session._id, {
                        stage6StepProgress: stepIndex + 1,
                    });
                    if (!updated) {
                        throw ErrorsAdapter.Core.createError(ErrorsAdapter.Core.ErrorsEnum.UNEXPECTED_ERROR);
                    }
                    return {
                        valid: true,
                        criticalError: false,
                        triggeredBsod: false,
                        feedbackKey: `cyberGame.stage6.feedback.step${stepIndex + 1}Complete`,
                        session: serializeSession(updated),
                    };
                }

                if (!isCompleteCertReport(payload.certReport)) {
                    return {
                        valid: false,
                        criticalError: false,
                        triggeredBsod: false,
                        feedbackKey: 'cyberGame.stage6.feedback.incompleteCertReport',
                        session: serializeSession(session),
                    };
                }

                const updated = await DB.update(session._id, {
                    status: 'COMPLETED',
                    virtualTime: CYBER_GAME_COMPLETED_TIME,
                    stage6StepProgress: 4,
                    completedAt: new Date(),
                    completedStages: addCompletedStage(session.completedStages, 6),
                });
                if (!updated) {
                    throw ErrorsAdapter.Core.createError(ErrorsAdapter.Core.ErrorsEnum.UNEXPECTED_ERROR);
                }

                return {
                    valid: true,
                    criticalError: false,
                    triggeredBsod: false,
                    feedbackKey: 'cyberGame.stage6.feedback.completed',
                    session: serializeSession(updated),
                };
            }

            const feedbackKey = getStage6CriticalErrorFeedbackKey(payload.command, stepIndex);
            const nextCriticalErrors = (session.stage6CriticalErrors ?? 0) + 1;

            if (nextCriticalErrors >= CYBER_GAME_STAGE_6_MAX_CRITICAL_ERRORS) {
                const resetState = await resetSessionToStage1(session);
                return {
                    valid: false,
                    criticalError: true,
                    triggeredBsod: true,
                    feedbackKey,
                    session: resetState,
                };
            }

            const updated = await DB.update(session._id, {
                stage6CriticalErrors: nextCriticalErrors,
                totalErrors: (session.totalErrors ?? 0) + 1,
            });
            if (!updated) {
                throw ErrorsAdapter.Core.createError(ErrorsAdapter.Core.ErrorsEnum.UNEXPECTED_ERROR);
            }

            return {
                valid: false,
                criticalError: true,
                triggeredBsod: false,
                feedbackKey,
                session: serializeSession(updated),
            };
        } catch (error) {
            logger.error('Unable to process stage 6 command', error);
            throw error;
        }
    }
}
