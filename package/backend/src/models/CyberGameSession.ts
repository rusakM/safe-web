import { Schema, Document, model } from 'mongoose';

import { Helper } from '../shared/defs';
import { SchemasGlobal } from '.';
import { CYBER_GAME_STAGE_TIMES, TCyberGameStage, TCyberGameStatus } from '../shared/cyber-game.contract';

interface ICyberGameSessionBasic {
    playerId?: string;
    currentStage?: TCyberGameStage;
    completedStages?: TCyberGameStage[];
    status?: TCyberGameStatus;
    virtualTime?: string;
    stage1PasswordSolved?: boolean;
    totpSecret?: string;
    stage6StartedAt?: Date | null;
    stage6CriticalErrors?: number;
    stage6StepProgress?: number;
    totalErrors?: number;
    resetCount?: number;
    startedAt?: Date;
    completedAt?: Date | null;
}

export interface ICyberGameSession extends ICyberGameSessionBasic, SchemasGlobal.Schemas.IDocument {}
export interface IDBCyberGameSession extends ICyberGameSessionBasic, Document {}

const CyberGameSessionSchema = new Schema<IDBCyberGameSession>(
    {
        playerId: {
            type: String,
            required: true,
        },
        currentStage: {
            type: Number,
            min: 1,
            max: 6,
            default: 1,
        },
        completedStages: {
            type: [Number],
            default: [],
        },
        status: {
            type: String,
            enum: ['IN_PROGRESS', 'COMPLETED'],
            default: 'IN_PROGRESS',
        },
        virtualTime: {
            type: String,
            default: CYBER_GAME_STAGE_TIMES[1],
        },
        stage1PasswordSolved: {
            type: Boolean,
            default: false,
        },
        totpSecret: {
            type: String,
            default: '',
        },
        stage6StartedAt: {
            type: Date,
            default: null,
        },
        stage6CriticalErrors: {
            type: Number,
            default: 0,
        },
        stage6StepProgress: {
            type: Number,
            default: 0,
        },
        totalErrors: {
            type: Number,
            default: 0,
        },
        resetCount: {
            type: Number,
            default: 0,
        },
        startedAt: {
            type: Date,
            default: Date.now,
        },
        completedAt: {
            type: Date,
            default: null,
        },
    },
    SchemasGlobal.Options.dbSchema
);

CyberGameSessionSchema.index({ playerId: 1 }, { unique: true });

export type TIndexes = 'playerId';

export const CyberGameSession = model<IDBCyberGameSession>(
    Helper.prepareTableName('cyber-game-session'),
    CyberGameSessionSchema
);
