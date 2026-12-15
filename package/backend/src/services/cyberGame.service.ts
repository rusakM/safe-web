import * as crypto from 'crypto';
import jwt from 'jsonwebtoken';

import { dbConnector } from '../core';
import { ConstantsEnv } from '../core/constants';
import * as ErrorsAdapter from '../core/errorAdapter';
import * as model from '../models/CyberGameSession';
import {
    CYBER_GAME_STAGE_6_DURATION_SECONDS,
    CYBER_GAME_STAGE_TIMES,
    ICyberGameAccessStatus,
    ICyberGameSessionState,
    TCyberGameStage,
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

    export function serializeSession(session: Model.ICyberGameSession): ICyberGameSessionState {
        const currentStage: TCyberGameStage = (session.currentStage ?? 1) as TCyberGameStage;
        const stage6StartedAtIso = session.stage6StartedAt ? new Date(session.stage6StartedAt).toISOString() : null;

        let stage6RemainingSeconds: number | null = null;
        if (currentStage === 6 && session.stage6StartedAt) {
            const startMs = new Date(session.stage6StartedAt).getTime();
            if (!Number.isNaN(startMs)) {
                stage6RemainingSeconds = Math.max(
                    0,
                    CYBER_GAME_STAGE_6_DURATION_SECONDS - Math.floor((Date.now() - startMs) / 1000)
                );
            }
        }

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

    export async function getOrCreateSession(playerId: string): Promise<ICyberGameSessionState> {
        try {
            const existing = await DB.Find.byIndex('playerId', playerId, 1);
            if (existing) {
                if (String(existing.playerId) !== String(playerId)) {
                    throw ErrorsAdapter.CyberGame.createError(ErrorsAdapter.CyberGame.ErrorsEnum.SESSION_NOT_FOUND);
                }
                return serializeSession(existing);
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
        } catch (error) {
            logger.error('Unable to reset cyber game session', error);
            throw error;
        }
    }
}
