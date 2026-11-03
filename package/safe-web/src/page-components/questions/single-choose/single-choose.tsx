import React, { useState } from "react";
import { useTranslate } from "@tolgee/react";
import type { IQuestionComponentProps } from "../questions.types";
import type { IIndexedQuestion } from "../../../types/course";
import GameButton from "../../../components/game-button/game-button";
import styles from "../questions.module.scss";

const SingleChoose: React.FC<IQuestionComponentProps> = ({
    group,
    question,
    showAnswer = false,
    playerResponse,
    playerScores,
    onSelectAnswer,
    isSummary = false,
}) => {
    const { t } = useTranslate();
    const scaleNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const [localResponses, setLocalResponses] = useState<Record<number, string>>({});

    const items: IIndexedQuestion[] =
        group?.items || (question ? [{ ...question, questionIndex: question.questionNumber ?? 0 }] : []);

    const handleAnswerClick = (questionIndex: number, answerValue: string) => {
        if (isSummary || showAnswer) return;
        setLocalResponses((prev) => ({
            ...prev,
            [questionIndex]: answerValue,
        }));

        if (onSelectAnswer) {
            if (group) {
                onSelectAnswer(questionIndex, answerValue);
            } else {
                (onSelectAnswer as (res: string) => void)(answerValue);
            }
        }
    };

    return (
        <div className={styles.groupWrapper}>
            {items.map((item, idx) => {
                const qIdx = item.questionIndex ?? idx;
                const existingScore = playerScores?.find((qs) => qs.question === qIdx);
                const currentResponse =
                    localResponses[qIdx] ?? existingScore?.response ?? playerResponse ?? "";

                const isScale = !item.answers || item.answers.length === 0 || item.answers.length === 10;
                const hasCorrectAnswer = Boolean(item.correctAnswer || item.correctAnswerIndex !== undefined);

                return (
                    <article key={`single-choose-${qIdx}`} className={styles.questionBlock}>
                        {item.question && (
                            <h2 className={styles.questionTitle}>{t(item.question)}</h2>
                        )}

                        {isScale ? (
                            <div className={styles.scaleGrid}>
                                {scaleNumbers.map((num) => {
                                    const answerVal = item.answers?.[num - 1] ?? String(num);
                                    const isSelected =
                                        currentResponse === answerVal ||
                                        currentResponse === String(num) ||
                                        (Number(currentResponse) >= 1 &&
                                            item.answers?.[Number(currentResponse) - 1] === answerVal);
                                    const isCorrect =
                                        hasCorrectAnswer &&
                                        (item.correctAnswer === answerVal ||
                                            item.correctAnswerIndex === num - 1 ||
                                            item.correctAnswer === String(num));

                                    const isHighlighted = (showAnswer && hasCorrectAnswer) ? isCorrect : isSelected;

                                    return (
                                        <GameButton
                                            key={`scale-${qIdx}-${num}`}
                                            size="scale"
                                            color={isHighlighted ? "violet" : "glass"}
                                            selected={isHighlighted}
                                            onClick={() => handleAnswerClick(qIdx, answerVal)}
                                        >
                                            {num}
                                        </GameButton>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className={styles.multiGrid}>
                                {item.answers?.map((ans, aIdx) => {
                                    const isSelected =
                                        currentResponse === ans || currentResponse === String(aIdx);
                                    const isCorrect =
                                        item.correctAnswer === ans ||
                                        item.correctAnswerIndex === aIdx ||
                                        item.correctAnswer === String(aIdx);

                                    const isHighlighted = (showAnswer && hasCorrectAnswer) ? isCorrect : isSelected;

                                    return (
                                        <GameButton
                                            key={`choice-${qIdx}-${aIdx}`}
                                            size="standard"
                                            color={isHighlighted ? "violet" : "glass"}
                                            selected={isHighlighted}
                                            onClick={() => handleAnswerClick(qIdx, ans)}
                                        >
                                            {ans ? t(ans) : `Option ${aIdx + 1}`}
                                        </GameButton>
                                    );
                                })}
                            </div>
                        )}
                    </article>
                );
            })}
        </div>
    );
};

export default SingleChoose;
