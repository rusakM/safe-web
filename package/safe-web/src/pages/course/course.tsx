import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useTranslate } from "@tolgee/react";

import PrimaryContainer from "../../components/primary-container/primary-container";
import CourseHeader from "../../components/course-header/course-header";
import CourseModulesPath from "../../page-components/course/course-modules-path/course-modules-path";
import CourseBibliography from "../../page-components/course/course-bibliography/course-bibliography";
import QuestionRenderer from "../../page-components/questions";

import {
    selectCurrentCourse,
    selectPlayerCourse,
} from "../../redux/course/course.selectors";
import {
    fetchCourseStart,
    fetchPlayerCourseStart,
    sendAnswerStart,
} from "../../redux/course/course.actions";
import {
    COURSE_SECTIONS_CONFIG,
    TYPES_ENUM,
} from "../../helpers/constants/course";
import { groupQuestions } from "../../helpers/course-navigation";

import styles from "./course.module.scss";

export type TCourseViewMode = "modules" | "bibliography" | "question";

interface CourseProps {
    children?: React.ReactNode;
    overrideViewMode?: TCourseViewMode;
}

const Course: React.FC<CourseProps> = ({ children, overrideViewMode }) => {
    const { t } = useTranslate();
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { courseId } = useParams<{ courseId: string }>();

    const course = useSelector(selectCurrentCourse);
    const playerCourse = useSelector(selectPlayerCourse);

    const [activeStageIndex, setActiveStageIndex] = useState<number>(0);
    const [activeGroupIndex, setActiveGroupIndex] = useState<number>(0);
    const [viewMode, setViewMode] = useState<TCourseViewMode>(overrideViewMode || "modules");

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

    const currentStageQuestions = useMemo(
        () => course?.modules?.[activeStageIndex]?.questions || [],
        [course?.modules, activeStageIndex]
    );

    const currentStageScores = useMemo(
        () =>
            playerCourse?.questionScores?.filter(
                (qs) => qs.module === activeStageIndex + 1
            ) || [],
        [playerCourse?.questionScores, activeStageIndex]
    );

    const questionGroups = useMemo(
        () => groupQuestions(currentStageQuestions),
        [currentStageQuestions]
    );

    const currentGroup = questionGroups[activeGroupIndex];

    const currentCourseId = course?._id;
    const playerCourseId = playerCourse?._id;

    // Send single answer handler (0-based moduleId and questionId)
    const handleSelectAnswer = useCallback(
        (questionIndexOrResponse: number | string, response?: string) => {
            if (currentCourseId) {
                const questionIndex =
                    typeof questionIndexOrResponse === "number"
                        ? questionIndexOrResponse
                        : 0;
                const answerValue = response ?? String(questionIndexOrResponse);

                dispatch(
                    sendAnswerStart({
                        courseId: currentCourseId,
                        moduleId: activeStageIndex,
                        questionId: questionIndex,
                        response: answerValue,
                        playerCourseId,
                    })
                );
            }
        },
        [dispatch, currentCourseId, activeStageIndex, playerCourseId]
    );

    // Auto-complete viewed content for CONTENT_TEXT and CONTENT_VIDEO
    useEffect(() => {
        if (
            viewMode === "question" &&
            currentCourseId &&
            currentGroup &&
            (currentGroup.type === TYPES_ENUM.CONTENT_TEXT ||
                currentGroup.type === TYPES_ENUM.CONTENT_VIDEO)
        ) {
            currentGroup.items.forEach((item) => {
                const isAlreadyScored = playerCourse?.questionScores?.some(
                    (qs) =>
                        qs.module === activeStageIndex + 1 &&
                        qs.question === item.questionIndex
                );

                if (!isAlreadyScored) {
                    dispatch(
                        sendAnswerStart({
                            courseId: currentCourseId,
                            moduleId: activeStageIndex,
                            questionId: item.questionIndex,
                            response: "VIEWED",
                            playerCourseId,
                        })
                    );
                }
            });
        }
    }, [
        viewMode,
        currentCourseId,
        currentGroup,
        activeStageIndex,
        playerCourse?.questionScores,
        playerCourseId,
        dispatch,
    ]);

    const handleGoBack = useCallback(() => {
        if (viewMode === "bibliography") {
            setViewMode("modules");
            return;
        }

        if (viewMode === "question") {
            if (activeGroupIndex > 0) {
                setActiveGroupIndex((prev) => prev - 1);
            } else {
                setViewMode("modules");
            }
            return;
        }

        // When in modules summary view, return to course list
        navigate("/courses");
    }, [viewMode, activeGroupIndex, navigate]);

    const handleGoNext = useCallback(() => {
        if (viewMode === "bibliography") {
            setViewMode("modules");
            return;
        }

        // Ensure current CONTENT_TEXT or CONTENT_VIDEO is marked as viewed on next
        if (
            currentCourseId &&
            currentGroup &&
            (currentGroup.type === TYPES_ENUM.CONTENT_TEXT ||
                currentGroup.type === TYPES_ENUM.CONTENT_VIDEO)
        ) {
            currentGroup.items.forEach((item) => {
                const isAlreadyScored = playerCourse?.questionScores?.some(
                    (qs) =>
                        qs.module === activeStageIndex + 1 &&
                        qs.question === item.questionIndex
                );
                if (!isAlreadyScored) {
                    dispatch(
                        sendAnswerStart({
                            courseId: currentCourseId,
                            moduleId: activeStageIndex,
                            questionId: item.questionIndex,
                            response: "VIEWED",
                            playerCourseId,
                        })
                    );
                }
            });
        }

        if (activeGroupIndex < questionGroups.length - 1) {
            setActiveGroupIndex((prev) => prev + 1);
        } else {
            // Completed current stage group -> return to modules hub to view progress
            setViewMode("modules");
        }
    }, [
        viewMode,
        activeGroupIndex,
        questionGroups.length,
        currentCourseId,
        currentGroup,
        activeStageIndex,
        playerCourse?.questionScores,
        playerCourseId,
        dispatch,
    ]);

    const handleOpenBibliography = useCallback(() => {
        setViewMode("bibliography");
    }, []);

    const handleSelectSection = useCallback((stageIndex: number) => {
        setActiveStageIndex(stageIndex);
        setActiveGroupIndex(0);
        setViewMode("question");
    }, []);

    const renderContent = () => {
        if (children) {
            return children;
        }

        switch (viewMode) {
            case "bibliography":
                return <CourseBibliography bibliography={course?.bibliography} />;

            case "question":
                if (currentGroup) {
                    return (
                        <QuestionRenderer
                            key={`stage-${activeStageIndex}-group-${activeGroupIndex}`}
                            group={currentGroup}
                            showAnswer={false}
                            playerScores={currentStageScores}
                            onSelectAnswer={handleSelectAnswer}
                        />
                    );
                }
                return (
                    <CourseModulesPath
                        course={course}
                        modulesStats={playerCourse?.modulesStats}
                        onSelectSection={handleSelectSection}
                    />
                );

            case "modules":
            default:
                return (
                    <CourseModulesPath
                        course={course}
                        modulesStats={playerCourse?.modulesStats}
                        onSelectSection={handleSelectSection}
                    />
                );
        }
    };

    const sectionConfig = COURSE_SECTIONS_CONFIG[activeStageIndex];
    const headerTitle =
        viewMode === "modules"
            ? t("active.course.hub.module.summary", "Podsumowanie modułu")
            : viewMode === "question" && sectionConfig
              ? t(sectionConfig.translationKey, sectionConfig.defaultTitle.replace("\n", " "))
              : undefined;

    return (
        <div className={styles.presenterWrapper}>
            <CourseHeader
                customTitle={headerTitle}
                module={course?.courseNumber || course?.moduleNumber || 1}
                section={activeStageIndex + 1}
                goBack={handleGoBack}
                goNext={handleGoNext}
                openBibliography={handleOpenBibliography}
                showBibliography={viewMode === "bibliography"}
                showNextButton={viewMode === "question"}
            />
            <PrimaryContainer direction="column" additionalClassess={styles.contentContainer}>
                {renderContent()}
            </PrimaryContainer>
        </div>
    );
};

export default Course;
