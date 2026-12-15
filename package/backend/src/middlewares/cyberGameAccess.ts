import { NextFunction, Request, Response } from 'express';

import * as ErrorsAdapter from '../core/errorAdapter';
import { cyberGameService } from '../services';
import { CYBER_GAME_ACCESS_HEADER } from '../shared/cyber-game.contract';
import { appResponse } from '../shared/route';

function extractHeaderToken(headerValue: string | string[] | undefined): string | undefined {
    if (Array.isArray(headerValue)) {
        return headerValue[0];
    }
    return headerValue;
}

export function requireCyberGameAccess(req: Request, res: Response, next: NextFunction): void {
    if (!cyberGameService.Helpers.isAccessGateEnabled()) {
        return next();
    }

    const token = extractHeaderToken(req.headers[CYBER_GAME_ACCESS_HEADER]);
    const userId = req.params.userId?.toString() ?? '';

    if (!cyberGameService.Helpers.verifyAccessToken(token, userId)) {
        appResponse.prepareErrorResponse(
            res,
            ErrorsAdapter.CyberGame.createError(ErrorsAdapter.CyberGame.ErrorsEnum.ACCESS_REQUIRED)
        );
        return;
    }

    return next();
}
