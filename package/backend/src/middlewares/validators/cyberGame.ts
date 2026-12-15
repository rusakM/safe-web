import Joi from 'joi';
import { NextFunction, Request, Response } from 'express';

import * as errorAdapter from '../../core/errorAdapter';

function validateRequestBody(schema: Joi.ObjectSchema, entity: string, req: Request, next: NextFunction) {
    const { error } = schema.validate(req.body);
    if (error) {
        throw errorAdapter.Core.createError(errorAdapter.Core.ErrorsEnum.VALIDATION_ERROR, {
            entity,
            details: error.details,
        });
    }

    return next();
}

export const validateVerifyAccessCode = (req: Request, _res: Response, next: NextFunction) => {
    const schema = Joi.object().keys({
        code: Joi.string().min(1).max(128).required(),
    });

    return validateRequestBody(schema, 'Verify cyber game access code', req, next);
};

export const validateStage1Passphrase = (req: Request, _res: Response, next: NextFunction) => {
    const schema = Joi.object().keys({
        passphrase: Joi.string().trim().min(1).max(200).required(),
    });

    return validateRequestBody(schema, 'Cyber game stage 1 passphrase', req, next);
};

export const validateStage1Mfa = (req: Request, _res: Response, next: NextFunction) => {
    const schema = Joi.object().keys({
        token: Joi.string().trim().min(1).max(32).required(),
    });

    return validateRequestBody(schema, 'Cyber game stage 1 MFA token', req, next);
};

export const validateStage2Action = (req: Request, _res: Response, next: NextFunction) => {
    const schema = Joi.object().keys({
        action: Joi.string().valid('PAY', 'BLOCK').required(),
        domain: Joi.string().trim().max(255).allow('').optional(),
    });

    return validateRequestBody(schema, 'Cyber game stage 2 action', req, next);
};

export const validateStage3Correction = (req: Request, _res: Response, next: NextFunction) => {
    const schema = Joi.object().keys({
        crapViolations: Joi.array().items(Joi.string().trim().min(1).max(64)).required(),
        originalYear: Joi.number().integer().required(),
        statementId: Joi.string().trim().min(1).max(128).required(),
    });

    return validateRequestBody(schema, 'Cyber game stage 3 correction', req, next);
};
