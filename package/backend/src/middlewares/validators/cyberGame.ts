import Joi from 'joi';
import { NextFunction, Request, Response } from 'express';

import * as errorAdapter from '../../core/errorAdapter';

export const validateVerifyAccessCode = (req: Request, res: Response, next: NextFunction) => {
    const schema = Joi.object().keys({
        code: Joi.string().min(1).max(128).required(),
    });

    const error: Joi.ValidationError = schema.validate(req.body).error;
    if (error) {
        throw errorAdapter.Core.createError(errorAdapter.Core.ErrorsEnum.VALIDATION_ERROR, {
            entity: 'Verify cyber game access code',
            details: error.details,
        });
    }

    return next();
};
