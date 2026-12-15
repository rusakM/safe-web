import type { IQuestion, IQuestionScreenGroup, IQuestionScore } from "../../types/course";

export interface IQuestionGroupComponentProps {
    group: IQuestionScreenGroup;
    showAnswer?: boolean;
    playerScores?: IQuestionScore[];
    onSelectAnswer?: (questionIndex: number, response: string) => void;
    isSummary?: boolean;
}

export interface IQuestionComponentProps {
    question?: IQuestion;
    group?: IQuestionScreenGroup;
    showAnswer?: boolean;
    playerResponse?: string;
    playerScores?: IQuestionScore[];
    isAnswerCorrect?: boolean;
    onSelectAnswer?: (questionIndexOrResponse: number | string, response?: string) => void;
    isSummary?: boolean;
}
