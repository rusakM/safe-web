import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useTranslate } from "@tolgee/react";

import PageContainer from "../../page-components/page-container/page-container";
import PrimaryContainer from "../../components/primary-container/primary-container";
import ToggleSwitch from "../../components/toggle-switch/toggle-switch";
import QuestionRenderer from "../../page-components/questions";

import {
    selectCurrentCourse,
    selectPlayerCourse,
} from "../../redux/course/course.selectors";
import {
    fetchCourseStart,
    fetchPlayerCourseStart,
} from "../../redux/course/course.actions";
import { useDeviceType } from "../../helpers/responsiveContainers";
import { TYPES_ENUM } from "../../helpers/constants/course";
import { constantsUrls } from "../../helpers/constants";
import type { IModule, IQuestion, IQuestionScore } from "../../types/course";

import styles from "./course-summary.module.scss";
import commonStyles from "../../styles/common.module.scss";

import CloseIcon from "../../assets/icons/close_gradient.svg";
import FeedbackCorrect from "../../assets/icons/feedback_correct.svg";
import FeedbackIncorrect from "../../assets/icons/feedback_incorrect.svg";

interface ISummaryQuestionItem {
    module: IModule;
    question: IQuestion;
    moduleIndex: number;
    questionIndex: number;
}

interface ISummarySection {
    id: string;
    title: string;
    hasToggle: boolean;
    hasFeedbackIcons: boolean;
    isFitTiles?: boolean;
    items: ISummaryQuestionItem[];
}

const CourseSummary: React.FC = () => {
    const { t } = useTranslate();
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { courseId } = useParams<{ courseId: string }>();
    const { isMobile } = useDeviceType();

    const course = useSelector(selectCurrentCourse);
    const playerCourse = useSelector(selectPlayerCourse);

    const [sectionShowAnswers, setSectionShowAnswers] = useState<Record<string, boolean>>({});

    useEffect(() => {
        if (courseId) {
            if (!course || course._id !== courseId) {
                dispatch(fetchCourseStart(courseId));
            }
            if (!playerCourse || playerCourse.courseId !== courseId) {
                dispatch(fetchPlayerCourseStart(courseId));
            }
        }
    }, [courseId, course, playerCourse, dispatch]);

    const toggleSectionAnswer = useCallback((sectionId: string) => {
        setSectionShowAnswers((prev) => ({
            ...prev,
            [sectionId]: !prev[sectionId],
        }));
    }, []);

    const handleClose = useCallback(() => {
        navigate(constantsUrls.Main.courses);
    }, [navigate]);

    const getQuestionScore = useCallback(
        (mod: IModule, q: IQuestion, mIdx: number, qIdx: number): IQuestionScore | undefined => {
            if (!playerCourse?.questionScores) return undefined;
            const exactMatch = playerCourse.questionScores.find(
                (qs) => qs.module === mIdx + 1 && qs.question === qIdx
            );
            if (exactMatch) return exactMatch;

            return playerCourse.questionScores.find(
                (qs) =>
                    mod.moduleNumber !== undefined &&
                    qs.module === mod.moduleNumber &&
                    q.questionNumber !== undefined &&
                    qs.question === q.questionNumber
            );
        },
        [playerCourse?.questionScores]
    );

    const checkIsAnswerCorrect = useCallback(
        (q: IQuestion, qScore?: IQuestionScore): boolean => {
            if ((qScore?.points ?? 0) > 0) return true;
            if (q.maxPoints === 0 && qScore?.response) {
                const correctVal =
                    q.correctAnswer ??
                    (typeof q.correctAnswerIndex === "number"
                        ? q.answers?.[q.correctAnswerIndex]
                        : undefined);
                if (correctVal !== undefined && qScore.response === correctVal) return true;
            }
            return false;
        },
        []
    );

    const sections: ISummarySection[] = useMemo(() => {
        if (!course?.modules) return [];

        const allItems: ISummaryQuestionItem[] = [];

        course.modules.forEach((mod, mIdx) => {
            mod.questions?.forEach((q, qIdx) => {
                if (
                    q.type === TYPES_ENUM.CONTENT_TEXT ||
                    q.type === TYPES_ENUM.CONTENT_VIDEO
                ) {
                    return;
                }

                // Skip non-scored items without answers (e.g. technical/info items)
                if (q.maxPoints === 0 && (!q.answers || q.answers.length === 0)) {
                    return;
                }

                allItems.push({
                    module: mod,
                    question: q,
                    moduleIndex: mIdx,
                    questionIndex: qIdx,
                });
            });
        });

        const preAssessmentItems: ISummaryQuestionItem[] = [];
        const postAssessmentItems: ISummaryQuestionItem[] = [];
        const trueFalseItems: ISummaryQuestionItem[] = [];
        const multipleChoiceItems: ISummaryQuestionItem[] = [];
        const fitTilesItems: ISummaryQuestionItem[] = [];

        allItems.forEach((item) => {
            const { question: q, moduleIndex: mIdx } = item;
            const answersCount = q.answers?.length ?? 0;

            if (q.type === TYPES_ENUM.SINGLE_CHOOSE && answersCount === 10) {
                if (mIdx <= 1) {
                    preAssessmentItems.push(item);
                } else {
                    postAssessmentItems.push(item);
                }
            } else if (
                q.type === TYPES_ENUM.TRUE_FALSE ||
                q.type === TYPES_ENUM.SELECT_CORRECT_ANSWER ||
                (q.type === TYPES_ENUM.SINGLE_CHOOSE && answersCount === 2)
            ) {
                trueFalseItems.push(item);
            } else if (
                q.type === TYPES_ENUM.MULTI_CHOOSE ||
                (q.type === TYPES_ENUM.SINGLE_CHOOSE && answersCount > 2 && answersCount !== 10)
            ) {
                multipleChoiceItems.push(item);
            } else if (q.type === TYPES_ENUM.FIT_TILES) {
                fitTilesItems.push(item);
            } else {
                if (answersCount === 2) {
                    trueFalseItems.push(item);
                } else {
                    multipleChoiceItems.push(item);
                }
            }
        });

        const result: ISummarySection[] = [];

        if (preAssessmentItems.length > 0) {
            result.push({
                id: "pre-assessment",
                title: t("course.results.section.pre-assessment", "Pytania wstępne"),
                hasToggle: false,
                hasFeedbackIcons: false,
                items: preAssessmentItems,
            });
        }

        if (postAssessmentItems.length > 0) {
            result.push({
                id: "post-assessment",
                title: t("course.results.section.post-assessment", "Pytania podsumowujące"),
                hasToggle: false,
                hasFeedbackIcons: false,
                items: postAssessmentItems,
            });
        }

        if (trueFalseItems.length > 0) {
            result.push({
                id: "true-false",
                title: t("course.results.section.true-false", "Prawda fałsz"),
                hasToggle: true,
                hasFeedbackIcons: true,
                items: trueFalseItems,
            });
        }

        if (multipleChoiceItems.length > 0) {
            result.push({
                id: "multiple-choice",
                title: t("course.results.section.multiple-choice", "Wielokrotny wybór"),
                hasToggle: true,
                hasFeedbackIcons: true,
                items: multipleChoiceItems,
            });
        }

        fitTilesItems.forEach((tileItem, tIdx) => {
            result.push({
                id: `fit-tiles-${tIdx}`,
                title: t("course.results.section.match-tiles", "Dopasowanie"),
                hasToggle: true,
                hasFeedbackIcons: false,
                isFitTiles: true,
                items: [tileItem],
            });
        });

        return result;
    }, [course?.modules, t]);

    return (
        <PageContainer>
            <PrimaryContainer direction="column" additionalClassess={commonStyles.smallVerticalPadding}>
                <div className={styles.summaryCard}>
                    {/* Close Button X */}
                    <button className={styles.closeButton} onClick={handleClose} aria-label="Close">
                        <img src={CloseIcon} alt="Close" />
                    </button>

                    {sections.map((section) => {
                        const isShowingAnswer = !!sectionShowAnswers[section.id];

                        return (
                            <section key={section.id} className={styles.summarySection}>
                                <div className={styles.sectionHeader}>
                                    <h2 className={styles.sectionTitle}>{section.title}</h2>
                                    {!isMobile && section.hasToggle && (
                                        <div className={styles.desktopToggle}>
                                            <ToggleSwitch
                                                labelPosition="left"
                                                value={isShowingAnswer}
                                                onToggle={() => toggleSectionAnswer(section.id)}
                                                label={t("course.results.show.answers.button", "Pokaż odpowiedzi")}
                                            />
                                        </div>
                                    )}
                                </div>

                                <div className={section.isFitTiles ? styles.fitTilesContainer : styles.questionsList}>
                                    {section.items.map((item) => {
                                        const { module: mod, question: q, moduleIndex: mIdx, questionIndex: qIdx } = item;
                                        const qScore = getQuestionScore(mod, q, mIdx, qIdx);
                                        const isAnswerCorrect = checkIsAnswerCorrect(q, qScore);

                                        return (
                                            <div
                                                key={`summary-q-${mIdx}-${qIdx}`}
                                                className={styles.questionRowWithFeedback}
                                            >
                                                {section.hasFeedbackIcons && (
                                                    <div className={styles.feedbackIcon}>
                                                        <img
                                                            src={isAnswerCorrect ? FeedbackCorrect : FeedbackIncorrect}
                                                            alt={isAnswerCorrect ? "Correct" : "Incorrect"}
                                                        />
                                                    </div>
                                                )}
                                                <div className={styles.questionComponentWrapper}>
                                                    <QuestionRenderer
                                                        question={q}
                                                        showAnswer={isShowingAnswer}
                                                        playerResponse={qScore?.response}
                                                        isAnswerCorrect={isAnswerCorrect}
                                                        isSummary={true}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {isMobile && section.hasToggle && (
                                    <div className={styles.mobileToggle}>
                                        <ToggleSwitch
                                            labelPosition="left"
                                            value={isShowingAnswer}
                                            onToggle={() => toggleSectionAnswer(section.id)}
                                            label={t("course.results.show.answers.button", "Pokaż odpowiedzi")}
                                        />
                                    </div>
                                )}
                            </section>
                        );
                    })}
                </div>
            </PrimaryContainer>
        </PageContainer>
    );
};

export default CourseSummary;
