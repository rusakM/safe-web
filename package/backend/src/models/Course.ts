import { Schema, Document, model } from 'mongoose';

import { Helper } from '../shared/defs';
import { SchemasGlobal } from '.';
import { ConstantsCourse } from '../core/constants';

export interface IMedia {
    data?: string;
    name?: string;
    type?: ConstantsCourse.Question.QUESTION_MEDIA_TYPES_ENUM;
    url?: string;
}

export type IQuestionMedia = IMedia;

export interface IQuestion {
    answers?: string[];
    correctAnswer?: string;
    correctAnswerIndex?: number | null;
    courseNumber?: number;
    description?: string;
    gameStage?: ConstantsCourse.Game.STAGE_ENUM;
    maxPoints?: number;
    media?: IMedia[];
    question?: string;
    questionNumber?: number;
    type?: ConstantsCourse.Question.TYPES_ENUM;
}

export interface IModule {
    questions?: IQuestion[];
    moduleNumber?: number;
    moduleNameTranslation?: string;
}

interface IBibliography {
    title?: string;
    url?: string;
}

interface ICourseBasic {
    bibliography?: IBibliography[];
    courseNumber?: number;
    modules?: IModule[];
    name?: string;
    nameTranslation?: string;
}

export interface ICourse extends ICourseBasic, SchemasGlobal.Schemas.IDocument {}
export interface IDBCourse extends ICourseBasic, Document {}

const CourseSchema = new Schema<IDBCourse>(
    {
        bibliography: [
            {
                title: String,
                url: String,
            },
        ],
        courseNumber: {
            type: Number,
            unique: true,
        },
        modules: [
            {
                questions: [
                    {
                        answers: [
                            {
                                type: String,
                            },
                        ],
                        correctAnswer: String,
                        correctAnswerIndex: {
                            type: Number,
                            min: 0,
                        },
                        courseNumber: {
                            type: Number,
                        },
                        description: String,
                        maxPoints: {
                            type: Number,
                            min: 0,
                        },
                        gameStage: {
                            type: String,
                            enum: Object.values(ConstantsCourse.Game.STAGE_ENUM),
                        },
                        media: [
                            {
                                type: {
                                    type: String,
                                    enum: Object.keys(ConstantsCourse.Question.QUESTION_MEDIA_TYPES_ENUM),
                                },
                                data: { type: String },
                                url: { type: String },
                                name: { type: String },
                            },
                        ],
                        question: String,
                        questionNumber: {
                            type: Number,
                            min: 0,
                        },
                        type: {
                            type: String,
                            enum: Object.keys(ConstantsCourse.Question.TYPES_ENUM),
                        },
                    },
                ],
                moduleNumber: Number,
                moduleNameTranslation: String,
            },
        ],
        name: String,
        nameTranslation: String,
    },
    SchemasGlobal.Options.dbSchema
);

export type TIndexes = 'courseNumber';

export const Course = model<IDBCourse>(Helper.prepareTableName('course'), CourseSchema);
