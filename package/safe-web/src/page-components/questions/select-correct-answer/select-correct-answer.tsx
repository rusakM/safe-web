import React, { useState } from "react";
import { useTranslate } from "@tolgee/react";
import type { IQuestionComponentProps } from "../questions.types";
import type { IIndexedQuestion } from "../../../types/course";
import GameButton from "../../../components/game-button/game-button";
import { resolveCourseMediaUrl } from "../../../helpers/course-media";
import styles from "../questions.module.scss";

const SelectCorrectAnswer: React.FC<IQuestionComponentProps> = ({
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
                const answers = item.answers || [];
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
                    <div key={`select-correct-${qIdx}`} className={styles.binaryRow}>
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

                        <div className={styles.selectCorrectButtonsWrapper}>
                            {answers.map((ans, aIdx) => {
                                const isSelected = currentResponse === ans;
                                const isCorrectOption =
                                    item.correctAnswer === ans || item.correctAnswerIndex === aIdx;
                                const isHighlighted = showAnswer ? isCorrectOption : isSelected;

                                return (
                                    <GameButton
                                        key={`option-${qIdx}-${aIdx}`}
                                        size="standard"
                                        color={isHighlighted ? "violet" : "glass"}
                                        selected={isHighlighted}
                                        additionalClasses={styles.selectCorrectButton}
                                        onClick={() => handleSelectOption(qIdx, ans)}
                                    >
                                        {ans ? t(ans) : `Option ${aIdx + 1}`}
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

export default SelectCorrectAnswer;
