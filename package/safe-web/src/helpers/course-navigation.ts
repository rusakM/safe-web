import { TYPES_ENUM } from "./constants/course";
import type { IQuestion, IIndexedQuestion, IQuestionScreenGroup } from "../types/course";

/**
 * Groups adjacent questions of the same type into a single screen group.
 * Standalone questions (FIT_TILES and CONTENT_VIDEO) always occupy their own screen group.
 *
 * @param questions List of module questions
 * @returns Screen groups for sequential navigation
 */
export const groupQuestions = (questions?: IQuestion[]): IQuestionScreenGroup[] => {
    if (!questions || questions.length === 0) {
        return [];
    }

    const groups: IQuestionScreenGroup[] = [];
    let currentGroup: IQuestionScreenGroup | null = null;

    questions.forEach((q, idx) => {
        const indexedQ: IIndexedQuestion = { ...q, questionIndex: idx };
        const qType = q.type || TYPES_ENUM.SELECT_CORRECT_ANSWER;
        const isStandalone =
            qType === TYPES_ENUM.FIT_TILES || qType === TYPES_ENUM.CONTENT_VIDEO;

        if (isStandalone) {
            if (currentGroup) {
                groups.push(currentGroup);
                currentGroup = null;
            }
            groups.push({
                type: qType,
                items: [indexedQ],
            });
        } else if (currentGroup && currentGroup.type === qType) {
            currentGroup.items.push(indexedQ);
        } else {
            if (currentGroup) {
                groups.push(currentGroup);
            }
            currentGroup = {
                type: qType,
                items: [indexedQ],
            };
        }
    });

    if (currentGroup) {
        groups.push(currentGroup);
    }

    return groups;
};
