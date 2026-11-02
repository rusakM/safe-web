import { constantsCourse } from "../helpers/constants";

export interface IQuestionMedia {
    data?: string;
    name?: string;
    url?: string;
    type?: constantsCourse.QUESTION_MEDIA_TYPES_ENUM;
}

export interface IQuestion {
    answers?: string[];
    correctAnswer?: string;
    correctAnswerIndex?: number | null;
    description?: string;
    maxPoints?: number;
    media?: IQuestionMedia[];
    question?: string;
    questionNumber?: number;
    type?: constantsCourse.TYPES_ENUM;
}

export interface IModule {
    questions?: IQuestion[];
    moduleNumber?: number;
    moduleNameTranslation?: string;
}

export interface IBibliography {
    title?: string;
    url?: string;
}

export interface ICourseListItem {
    _id: string;
    courseNumber: number;
}

export interface ICourse {
    _id?: string;
    bibliography?: IBibliography[];
    courseNumber?: number;
    moduleNumber?: number;
    modules?: IModule[];
    name?: string;
    nameTranslation?: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface IQuestionScore {
    correctAnswer?: string;
    module?: number;
    points?: number;
    question?: number;
    respondAt?: string;
    response?: string;
}

export interface IModuleStats {
    module?: number;
    status?: string;
}

export interface IPlayerCourse {
    _id?: string;
    isFinished?: boolean;
    courseId?: string;
    modulesStats?: IModuleStats[];
    playerId?: string;
    questionScores?: IQuestionScore[];
    score?: number;
    createdAt?: string;
    updatedAt?: string;
}

export interface ICourseStats {
    courseId: string;
    isFinished: boolean;
}

export interface ISendAnswerPayload {
    courseId: string;
    moduleId: number;
    questionId?: number;
    response?: string;
    playerCourseId?: string;
}

export interface IIndexedQuestion extends IQuestion {
    questionIndex: number;
}

export interface IQuestionScreenGroup {
    type: constantsCourse.TYPES_ENUM;
    items: IIndexedQuestion[];
}

export interface IQuestionGroupComponentProps {
    group: IQuestionScreenGroup;
    showAnswer: boolean;
    playerScores?: IQuestionScore[];
    onSelectAnswer?: (questionIndex: number, response: string) => void;
}
