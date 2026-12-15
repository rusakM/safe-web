import { Request, Response, Router } from 'express';

import * as ErrorsAdapter from '../core/errorAdapter';
import { requireCyberGameAccess } from '../middlewares/cyberGameAccess';
import {
    validateStage1Mfa,
    validateStage1Passphrase,
    validateStage2Action,
    validateStage3Correction,
    validateStage4Report,
    validateStage5Incident,
    validateStage6Command,
    validateVerifyAccessCode,
} from '../middlewares/validators/cyberGame';
import { cyberGameService } from '../services';
import {
    CYBER_GAME_ACCESS_HEADER,
    ICyberGameVerifyAccessRequest,
    ICyberGameVerifyAccessResponse,
    IStage1MfaRequest,
    IStage1PassphraseRequest,
    IStage2ActionRequest,
    IStage3CorrectionRequest,
    IStage4ReportRequest,
    IStage5IncidentRequest,
    IStage6CommandRequest,
} from '../shared/cyber-game.contract';
import { appResponse, appRoute } from '../shared/route';
import { security } from '../shared/security';

function extractAccessToken(req: Request): string | undefined {
    const headerValue = req.headers[CYBER_GAME_ACCESS_HEADER];
    return Array.isArray(headerValue) ? headerValue[0] : headerValue;
}

async function executeCyberGameAction<T>(res: Response, action: () => Promise<T>) {
    try {
        const result = await action();
        return appResponse.prepareJsonResponse(res, result);
    } catch (error) {
        if (error instanceof ErrorsAdapter.ApiError) {
            return appResponse.prepareErrorResponse(res, error);
        }
        throw error;
    }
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
    return executeCyberGameAction(res, () => cyberGameService.Helpers.getOrCreateSession(userId));
}

async function resetSession(req: Request, res: Response) {
    const userId = req.params.userId?.toString() ?? '';
    return executeCyberGameAction(res, () => cyberGameService.Helpers.resetSession(userId));
}

async function submitStage1Passphrase(req: Request, res: Response) {
    const userId = req.params.userId?.toString() ?? '';
    const { passphrase } = req.body as IStage1PassphraseRequest;
    return executeCyberGameAction(res, () => cyberGameService.Helpers.verifyStage1Passphrase(userId, passphrase));
}

async function submitStage1Mfa(req: Request, res: Response) {
    const userId = req.params.userId?.toString() ?? '';
    const { token } = req.body as IStage1MfaRequest;
    return executeCyberGameAction(res, () => cyberGameService.Helpers.verifyStage1Mfa(userId, token));
}

async function submitStage2Action(req: Request, res: Response) {
    const userId = req.params.userId?.toString() ?? '';
    const { action, domain } = req.body as IStage2ActionRequest;
    return executeCyberGameAction(res, () => cyberGameService.Helpers.processStage2Action(userId, action, domain));
}

async function submitStage3Correction(req: Request, res: Response) {
    const userId = req.params.userId?.toString() ?? '';
    const payload = req.body as IStage3CorrectionRequest;
    return executeCyberGameAction(res, () => cyberGameService.Helpers.processStage3Correction(userId, payload));
}

async function submitStage4Report(req: Request, res: Response) {
    const userId = req.params.userId?.toString() ?? '';
    const payload = req.body as IStage4ReportRequest;
    return executeCyberGameAction(res, () => cyberGameService.Helpers.processStage4Report(userId, payload));
}

async function submitStage5Incident(req: Request, res: Response) {
    const userId = req.params.userId?.toString() ?? '';
    const payload = req.body as IStage5IncidentRequest;
    return executeCyberGameAction(res, () => cyberGameService.Helpers.processStage5Incident(userId, payload));
}

async function submitStage6Command(req: Request, res: Response) {
    const userId = req.params.userId?.toString() ?? '';
    const payload = req.body as IStage6CommandRequest;
    return executeCyberGameAction(res, () => cyberGameService.Helpers.processStage6Command(userId, payload));
}

export default function setup(router: Router) {
    const routes = appRoute.getMap().cyberGame;

    router.get(routes.access, security.validateAuthenticatedRequest, getAccessStatus);

    router.post(
        routes.verifyAccess,
        security.validateAuthenticatedRequest,
        validateVerifyAccessCode,
        verifyAccessCode
    );

    router.get(routes.session, security.validateAuthenticatedRequest, requireCyberGameAccess, getSession);

    router.post(routes.resetSession, security.validateAuthenticatedRequest, requireCyberGameAccess, resetSession);

    router.post(
        routes.stage1Passphrase,
        security.validateAuthenticatedRequest,
        requireCyberGameAccess,
        validateStage1Passphrase,
        submitStage1Passphrase
    );

    router.post(
        routes.stage1Mfa,
        security.validateAuthenticatedRequest,
        requireCyberGameAccess,
        validateStage1Mfa,
        submitStage1Mfa
    );

    router.post(
        routes.stage2Action,
        security.validateAuthenticatedRequest,
        requireCyberGameAccess,
        validateStage2Action,
        submitStage2Action
    );

    router.post(
        routes.stage3Correction,
        security.validateAuthenticatedRequest,
        requireCyberGameAccess,
        validateStage3Correction,
        submitStage3Correction
    );

    router.post(
        routes.stage4Report,
        security.validateAuthenticatedRequest,
        requireCyberGameAccess,
        validateStage4Report,
        submitStage4Report
    );

    router.post(
        routes.stage5Incident,
        security.validateAuthenticatedRequest,
        requireCyberGameAccess,
        validateStage5Incident,
        submitStage5Incident
    );

    router.post(
        routes.stage6Command,
        security.validateAuthenticatedRequest,
        requireCyberGameAccess,
        validateStage6Command,
        submitStage6Command
    );
}
