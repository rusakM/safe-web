import React, { useState } from "react";
import { useTranslate } from "@tolgee/react";
import type { IQuestionComponentProps } from "../questions.types";
import type { IIndexedQuestion } from "../../../types/course";
import GameButton from "../../../components/game-button/game-button";
import styles from "../questions.module.scss";

interface ITilePair {
    pairNumber: number;
    tile1: number;
    tile2: number;
}

const parsePairs = (raw?: string): ITilePair[] => {
    if (!raw) return [];
    try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
            return parsed
                .map((item, idx) => {
                    if (Array.isArray(item) && item.length === 2) {
                        return { pairNumber: idx + 1, tile1: Number(item[0]), tile2: Number(item[1]) };
                    }
                    if (item && typeof item === "object" && "tile1" in item && "tile2" in item) {
                        return item as ITilePair;
                    }
                    return null;
                })
                .filter(Boolean) as ITilePair[];
        }
    } catch {
        // invalid json
    }
    return [];
};

const FitTiles: React.FC<IQuestionComponentProps> = ({
    group,
    question,
    showAnswer = false,
    playerResponse,
    playerScores,
    onSelectAnswer,
    isSummary = false,
}) => {
    const { t } = useTranslate();
    const item: IIndexedQuestion | undefined =
        group?.items?.[0] || (question ? { ...question, questionIndex: question.questionNumber ?? 0 } : undefined);

    const qIdx = item?.questionIndex ?? 0;
    const existingScore = playerScores?.find((qs) => qs.question === qIdx);
    const initialSaved = existingScore?.response || playerResponse || "";

    const [pairs, setPairs] = useState<ITilePair[]>(() => parsePairs(initialSaved));
    const [pendingTileIndex, setPendingTileIndex] = useState<number | null>(null);

    if (!item) {
        return null;
    }

    const answers = item.answers || [];
    const maxPairs = Math.floor(answers.length / 2);
    const savedPairs = pairs.length > 0 ? pairs : parsePairs(initialSaved);
    const activePairs = showAnswer && item.correctAnswer ? parsePairs(item.correctAnswer) : savedPairs;

    const handleTileClick = (clickedIdx: number) => {
        if (isSummary || showAnswer) return;

        const existingPair = pairs.find((p) => p.tile1 === clickedIdx || p.tile2 === clickedIdx);
        if (existingPair) {
            setPairs((prev) => prev.filter((p) => p !== existingPair));
            if (pendingTileIndex === clickedIdx) {
                setPendingTileIndex(null);
            }
            return;
        }

        if (pendingTileIndex === clickedIdx) {
            setPendingTileIndex(null);
            return;
        }

        if (pendingTileIndex === null) {
            setPendingTileIndex(clickedIdx);
            return;
        }

        const usedPairNumbers = new Set(pairs.map((p) => p.pairNumber));
        let nextPairNumber = 1;
        while (usedPairNumbers.has(nextPairNumber)) {
            nextPairNumber++;
        }

        const newPair: ITilePair = {
            pairNumber: nextPairNumber,
            tile1: pendingTileIndex,
            tile2: clickedIdx,
        };

        const updatedPairs = [...pairs, newPair];
        setPairs(updatedPairs);
        setPendingTileIndex(null);

        if (updatedPairs.length === maxPairs && maxPairs > 0) {
            const formatted = updatedPairs.map((p) => [p.tile1, p.tile2]);
            const serialized = JSON.stringify(formatted);
            if (onSelectAnswer) {
                if (group) {
                    onSelectAnswer(qIdx, serialized);
                } else {
                    (onSelectAnswer as (res: string) => void)(serialized);
                }
            }
        }
    };

    const isGridSix = answers.length === 6;
    const gridClass = isSummary
        ? styles.summaryTilesGrid
        : isGridSix
          ? styles.tilesGridSix
          : styles.tilesGrid;

    return (
        <article className={styles.questionBlock}>
            {!isSummary && item.question && (
                <h2 className={styles.questionTitle}>{t(item.question)}</h2>
            )}

            <div className={gridClass}>
                {answers.map((ans, idx) => {
                    const matchedPair = activePairs.find((p) => p.tile1 === idx || p.tile2 === idx);
                    const isPending = !showAnswer && pendingTileIndex === idx;
                    const isSelected = Boolean(matchedPair) || isPending;

                    const additionalClasses = [
                        isPending ? styles.tilePending : "",
                        isSummary ? styles.summaryTileButton : "",
                    ]
                        .filter(Boolean)
                        .join(" ") || undefined;

                    return (
                        <GameButton
                            key={`tile-${qIdx}-${idx}`}
                            size="tile"
                            color={isSelected ? "violet" : "glass"}
                            selected={isSelected}
                            number={matchedPair ? matchedPair.pairNumber : undefined}
                            additionalClasses={additionalClasses}
                            onClick={() => handleTileClick(idx)}
                        >
                            {ans ? t(ans) : `Tile ${idx + 1}`}
                        </GameButton>
                    );
                })}
            </div>
        </article>
    );
};

export default FitTiles;
