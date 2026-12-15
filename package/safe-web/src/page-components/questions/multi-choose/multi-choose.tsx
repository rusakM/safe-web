import React, { useState } from "react";
import { useTranslate } from "@tolgee/react";
import type { IQuestionComponentProps } from "../questions.types";
import type { IIndexedQuestion } from "../../../types/course";
import GameButton from "../../../components/game-button/game-button";
import styles from "../questions.module.scss";

const parseSelectedIndices = (raw?: string, answers: string[] = []): number[] => {
    if (!raw) return [];
    try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
            if (parsed.every((x) => typeof x === "number")) {
                return parsed as number[];
            }
            return parsed
                .map((val) => answers.indexOf(String(val)))
                .filter((i) => i !== -1);
        }
    } catch {
        const idx = answers.indexOf(raw);
        if (idx !== -1) return [idx];
    }
    return [];
};

const getRequiredCount = (item: IIndexedQuestion): number => {
    if (item.correctAnswer) {
        try {
            const parsed = JSON.parse(item.correctAnswer);
            if (Array.isArray(parsed) && parsed.length > 0) {
                return parsed.length;
            }
        } catch {
            // raw string
        }
    }
    return 2;
};

const MultiChoose: React.FC<IQuestionComponentProps> = ({
    group,
    question,
    showAnswer = false,
    playerResponse,
    playerScores,
    onSelectAnswer,
    isSummary = false,
}) => {
    const { t } = useTranslate();
    const [localSelected, setLocalSelected] = useState<Record<number, number[]>>({});

    const items: IIndexedQuestion[] =
        group?.items || (question ? [{ ...question, questionIndex: question.questionNumber ?? 0 }] : []);

    const handleToggleOption = (qIdx: number, item: IIndexedQuestion, optIdx: number) => {
        if (isSummary || showAnswer) return;
        const answers = item.answers || [];
        const requiredCount = getRequiredCount(item);
        const existingScore = playerScores?.find((qs) => qs.question === qIdx);
        const initialSaved = existingScore?.response || playerResponse || "";
        const current = localSelected[qIdx] ?? parseSelectedIndices(initialSaved, answers);

        let next: number[];
        if (current.includes(optIdx)) {
            next = current.filter((i) => i !== optIdx);
        } else {
            if (current.length < requiredCount) {
                next = [...current, optIdx];
            } else {
                next = [...current.slice(1), optIdx];
            }
        }

        setLocalSelected((prev) => ({ ...prev, [qIdx]: next }));

        if (next.length === requiredCount) {
            const serialized = JSON.stringify(next);
            if (onSelectAnswer) {
                if (group) {
                    onSelectAnswer(qIdx, serialized);
                } else {
                    (onSelectAnswer as (res: string) => void)(serialized);
                }
            }
        }
    };

    return (
        <div className={styles.groupWrapper}>
            {items.map((item, idx) => {
                const qIdx = item.questionIndex ?? idx;
                const answers = item.answers || [];
                const existingScore = playerScores?.find((qs) => qs.question === qIdx);
                const initialSaved = existingScore?.response || playerResponse || "";
                const selectedList = localSelected[qIdx] ?? parseSelectedIndices(initialSaved, answers);

                return (
                    <article key={`multi-choose-${qIdx}`} className={styles.questionBlock}>
                        {item.question && (
                            <h2 className={styles.questionTitle}>{t(item.question)}</h2>
                        )}
                        <div className={styles.multiGrid}>
                            {answers.map((ans, aIdx) => {
                                const isSelected = selectedList.includes(aIdx) || initialSaved === ans;
                                let isCorrectOption = false;

                                if (item.correctAnswer) {
                                    try {
                                        const parsed = JSON.parse(item.correctAnswer);
                                        if (Array.isArray(parsed)) {
                                            isCorrectOption =
                                                parsed.includes(aIdx) ||
                                                parsed.includes(ans) ||
                                                parsed.includes(String(aIdx));
                                        } else {
                                            isCorrectOption =
                                                item.correctAnswer === ans ||
                                                item.correctAnswer === String(aIdx);
                                        }
                                    } catch {
                                        isCorrectOption =
                                            item.correctAnswer === ans ||
                                            item.correctAnswer === String(aIdx);
                                    }
                                }

                                const isHighlighted = showAnswer ? isCorrectOption : isSelected;

                                return (
                                    <GameButton
                                        key={`option-${qIdx}-${aIdx}`}
                                        size="standard"
                                        color={isHighlighted ? "violet" : "glass"}
                                        selected={isHighlighted}
                                        onClick={() => handleToggleOption(qIdx, item, aIdx)}
                                    >
                                        {ans ? t(ans) : `Option ${aIdx + 1}`}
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

export default MultiChoose;
