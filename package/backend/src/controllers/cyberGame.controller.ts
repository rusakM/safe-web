import { Request, Response, Router } from 'express';

import * as ErrorsAdapter from '../core/errorAdapter';
import { requireCyberGameAccess } from '../middlewares/cyberGameAccess';
import { validateVerifyAccessCode } from '../middlewares/validators/cyberGame';
import { cyberGameService } from '../services';
import {
    CYBER_GAME_ACCESS_HEADER,
    ICyberGameVerifyAccessRequest,
    ICyberGameVerifyAccessResponse,
} from '../shared/cyber-game.contract';
import { appResponse, appRoute } from '../shared/route';
import { security } from '../shared/security';

function extractAccessToken(req: Request): string | undefined {
    const headerValue = req.headers[CYBER_GAME_ACCESS_HEADER];
    return Array.isArray(headerValue) ? headerValue[0] : headerValue;
}

async function getAccessStatus(req: Request, res: Response) {
    const userId = req.params.userId?.toString() ?? '';
    const token = extractAccessToken(req);
    const status = cyberGameService.Helpers.getAccessStatus(userId, token);
    return appResponse.prepareJsonResponse(res, status);
}

async function verifyAccessCode(req: Request, res: Response) {
    const userId = req.params.userId?.toString() ?? '';
    const { code } = req.body as ICyberGameVerifyAccessRequest;

    if (cyberGameService.Helpers.isAccessGateEnabled() && !cyberGameService.Helpers.verifyAccessCode(code)) {
        return appResponse.prepareErrorResponse(
            res,
            ErrorsAdapter.CyberGame.createError(ErrorsAdapter.CyberGame.ErrorsEnum.INVALID_ACCESS_CODE)
        );
    }

    const responsePayload: ICyberGameVerifyAccessResponse = {
        granted: true,
        accessToken: cyberGameService.Helpers.generateAccessToken(userId),
    };

    return appResponse.prepareJsonResponse(res, responsePayload);
}

async function getSession(req: Request, res: Response) {
    const userId = req.params.userId?.toString() ?? '';
    try {
        const session = await cyberGameService.Helpers.getOrCreateSession(userId);
        return appResponse.prepareJsonResponse(res, session);
    } catch (error) {
        if (error instanceof ErrorsAdapter.ApiError) {
            return appResponse.prepareErrorResponse(res, error);
        }
        throw error;
    }
}

async function resetSession(req: Request, res: Response) {
    const userId = req.params.userId?.toString() ?? '';
    try {
        const session = await cyberGameService.Helpers.resetSession(userId);
        return appResponse.prepareJsonResponse(res, session);
    } catch (error) {
        if (error instanceof ErrorsAdapter.ApiError) {
            return appResponse.prepareErrorResponse(res, error);
        }
        throw error;
    }
}

export default function setup(router: Router) {
    router.get(appRoute.getMap().cyberGame.access, security.validateAuthenticatedRequest, getAccessStatus);

    router.post(
        appRoute.getMap().cyberGame.verifyAccess,
        security.validateAuthenticatedRequest,
        validateVerifyAccessCode,
        verifyAccessCode
    );

    router.get(
        appRoute.getMap().cyberGame.session,
        security.validateAuthenticatedRequest,
        requireCyberGameAccess,
        getSession
    );

    router.post(
        appRoute.getMap().cyberGame.resetSession,
        security.validateAuthenticatedRequest,
        requireCyberGameAccess,
        resetSession
    );
}
