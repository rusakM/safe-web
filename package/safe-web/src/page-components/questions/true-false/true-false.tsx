import React, { useState } from "react";
import { useTranslate } from "@tolgee/react";
import type { IQuestionComponentProps } from "../questions.types";
import type { IIndexedQuestion } from "../../../types/course";
import GameButton from "../../../components/game-button/game-button";
import { resolveCourseMediaUrl } from "../../../helpers/course-media";
import styles from "../questions.module.scss";

const TrueFalse: React.FC<IQuestionComponentProps> = ({
    group,
    question,
    showAnswer = false,
    playerResponse,
    playerScores,
    onSelectAnswer,
    isSummary = false,
}) => {
    const { t } = useTranslate();
    const [localResponses, setLocalResponses] = useState<Record<number, string>>({});

    const items: IIndexedQuestion[] =
        group?.items || (question ? [{ ...question, questionIndex: question.questionNumber ?? 0 }] : []);

    const handleSelectOption = (questionIndex: number, ans: string) => {
        if (isSummary || showAnswer) return;
        setLocalResponses((prev) => ({
            ...prev,
            [questionIndex]: ans,
        }));

        if (onSelectAnswer) {
            if (group) {
                onSelectAnswer(questionIndex, ans);
            } else {
                (onSelectAnswer as (res: string) => void)(ans);
            }
        }
    };

    return (
        <div className={styles.groupWrapper}>
            {items.map((item, idx) => {
                const qIdx = item.questionIndex ?? idx;
                const rawAnswers = item.answers?.length ? item.answers : ["True", "False"];
                const existingScore = playerScores?.find((qs) => qs.question === qIdx);
                const currentResponse =
                    localResponses[qIdx] ?? existingScore?.response ?? playerResponse ?? "";

                const photoMedia = !isSummary
                    ? item.media?.find(
                          (m) =>
                              m.type === "PHOTO" ||
                              m.type?.toString() === "PHOTO" ||
                              Boolean(m.url)
                      )
                    : undefined;

                return (
                    <div key={`true-false-${qIdx}`} className={styles.binaryRow}>
                        <div className={styles.binaryTextContainer}>
                            {photoMedia && (
                                <img
                                    src={resolveCourseMediaUrl(photoMedia)}
                                    alt={photoMedia.name || `Question illustration ${qIdx + 1}`}
                                    className={styles.binaryImage}
                                />
                            )}
                            {item.question && (
                                <h2 className={styles.questionTitle}>{t(item.question)}</h2>
                            )}
                        </div>

                        <div className={styles.binaryButtonsWrapper}>
                            {rawAnswers.map((ans, aIdx) => {
                                const normCurrent = currentResponse.trim().toLowerCase();
                                const normAns = ans.trim().toLowerCase();
                                const isAnsTrue = normAns === "prawda" || normAns === "true";
                                const isAnsFalse = normAns === "fałsz" || normAns === "falsz" || normAns === "false";
                                const isCurrentTrue = normCurrent === "prawda" || normCurrent === "true";
                                const isCurrentFalse = normCurrent === "fałsz" || normCurrent === "falsz" || normCurrent === "false";
                                const isSelected =
                                    normCurrent !== "" &&
                                    (normCurrent === normAns ||
                                        (isAnsTrue && isCurrentTrue) ||
                                        (isAnsFalse && isCurrentFalse));

                                const normCorrect = (item.correctAnswer || "").trim().toLowerCase();
                                const isCorrectTrue = normCorrect === "prawda" || normCorrect === "true";
                                const isCorrectFalse = normCorrect === "fałsz" || normCorrect === "falsz" || normCorrect === "false";
                                const isCorrectOption =
                                    (normCorrect !== "" &&
                                        (normCorrect === normAns ||
                                            (isAnsTrue && isCorrectTrue) ||
                                            (isAnsFalse && isCorrectFalse))) ||
                                    item.correctAnswerIndex === aIdx;

                                const isHighlighted = showAnswer ? isCorrectOption : isSelected;

                                const translationKey =
                                    ans.toLowerCase() === "true" || ans.toLowerCase() === "prawda"
                                        ? "active.course.true"
                                        : ans.toLowerCase() === "false" || ans.toLowerCase() === "fałsz"
                                          ? "active.course.false"
                                          : ans;

                                const displayLabel = t(translationKey, ans);

                                return (
                                    <GameButton
                                        key={`tf-${qIdx}-${aIdx}`}
                                        size="standard"
                                        color={isHighlighted ? "violet" : "glass"}
                                        selected={isHighlighted}
                                        onClick={() => handleSelectOption(qIdx, ans)}
                                    >
                                        {displayLabel}
                                    </GameButton>
                                );
                            })}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default TrueFalse;
