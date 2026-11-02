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
}) => {
    const { t } = useTranslate();
    const scaleNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const [localResponses, setLocalResponses] = useState<Record<number, string>>({});

    const items: IIndexedQuestion[] =
        group?.items || (question ? [{ ...question, questionIndex: question.questionNumber ?? 0 }] : []);

    const handleNumClick = (questionIndex: number, _num: number, answerValue: string) => {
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

                return (
                    <article key={`single-choose-${qIdx}`} className={styles.questionBlock}>
                        {item.question && (
                            <h2 className={styles.questionTitle}>{t(item.question)}</h2>
                        )}
                        <div className={styles.scaleGrid}>
                            {scaleNumbers.map((num) => {
                                const answerVal = item.answers?.[num - 1] ?? String(num);
                                const isSelected =
                                    currentResponse === answerVal ||
                                    currentResponse === String(num) ||
                                    (Number(currentResponse) >= 1 &&
                                        item.answers?.[Number(currentResponse) - 1] === answerVal);
                                const isCorrect =
                                    showAnswer &&
                                    (item.correctAnswer === answerVal ||
                                        item.correctAnswerIndex === num - 1 ||
                                        item.correctAnswer === String(num));

                                return (
                                    <GameButton
                                        key={`scale-${qIdx}-${num}`}
                                        size="scale"
                                        color={isCorrect ? "correct" : isSelected ? "violet" : "glass"}
                                        selected={isSelected}
                                        onClick={() => handleNumClick(qIdx, num, answerVal)}
                                    >
                                        {num}
                                    </GameButton>
                                );
                            })}
                        </div>
                    </article>
                );
            })}
        </div>
    );
};

export default SingleChoose;
