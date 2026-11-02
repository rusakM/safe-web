import React from "react";
import { useTranslate } from "@tolgee/react";
import type { ICourse, IModuleStats } from "../../../types/course";
import { COURSE_SECTIONS_CONFIG } from "../../../helpers/constants/course";

import styles from "./course-modules-path.module.scss";

import Module1Icon from "../../../assets/courses/modules/module1.svg";
import Module2Icon from "../../../assets/courses/modules/module2.svg";
import Module3Icon from "../../../assets/courses/modules/module3.svg";
import Module4Icon from "../../../assets/courses/modules/module4.svg";
import Module5Icon from "../../../assets/courses/modules/module5.svg";
import Module6Icon from "../../../assets/courses/modules/module6.svg";
import Module7Icon from "../../../assets/courses/modules/module7.svg";

const MODULE_ICONS = [
    Module1Icon,
    Module2Icon,
    Module3Icon,
    Module4Icon,
    Module5Icon,
    Module6Icon,
    Module7Icon,
];

interface CourseModulesPathProps {
    course?: ICourse | null;
    modulesStats?: IModuleStats[];
    onSelectSection?: (sectionIndex: number) => void;
}

const CourseModulesPath: React.FC<CourseModulesPathProps> = ({
    course,
    modulesStats,
    onSelectSection,
}) => {
    const { t } = useTranslate();

    const sectionNodes = COURSE_SECTIONS_CONFIG.map((config, idx) => {
        const customTitle = course?.modules?.[idx]?.moduleNameTranslation;
        const label = customTitle ? t(customTitle) : t(config.translationKey, config.defaultTitle);
        const status = modulesStats?.find((m) => m.module === idx + 1)?.status || "NOT_STARTED";

        let fillStart = "rgba(37, 37, 37, 0.78)";
        let fillEnd = "rgba(60, 60, 60, 0.55)";
        let strokeStart = "rgba(255, 255, 255, 0.55)";
        let strokeEnd = "rgba(255, 255, 255, 0.35)";

        if (status === "COMPLETED") {
            fillStart = "#7B42F6";
            fillEnd = "#5E28C6";
            strokeStart = "#A888FF";
            strokeEnd = "#703ADA";
        } else if (status === "PENDING") {
            fillStart = "rgba(255, 255, 255, 0.52)";
            fillEnd = "rgba(225, 225, 225, 0.36)";
            strokeStart = "rgba(255, 255, 255, 0.85)";
            strokeEnd = "rgba(255, 255, 255, 0.65)";
        }

        return {
            id: idx,
            icon: MODULE_ICONS[idx % MODULE_ICONS.length],
            label,
            status,
            fillStart,
            fillEnd,
            strokeStart,
            strokeEnd,
        };
    });

    const firstRow = sectionNodes.slice(0, 4);
    const secondRow = sectionNodes.slice(4, 7);

    const renderNode = (node: (typeof sectionNodes)[0]) => {
        const isCompleted = node.status === "COMPLETED";

        return (
            <div
                key={`node-${node.id}`}
                className={styles.nodeItem}
                data-status={node.status}
                onClick={() => {
                    if (onSelectSection) {
                        onSelectSection(node.id);
                    }
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                        if (onSelectSection) {
                            onSelectSection(node.id);
                        }
                    }
                }}
            >
                <div className={styles.hexagonWrapper}>
                    <svg
                        className={styles.hexagonSvg}
                        viewBox="0 0 100 100"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                    >
                        <defs>
                            <linearGradient id={`hexFill-${node.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor={node.fillStart} />
                                <stop offset="100%" stopColor={node.fillEnd} />
                            </linearGradient>
                            <linearGradient id={`hexStroke-${node.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor={node.strokeStart} />
                                <stop offset="100%" stopColor={node.strokeEnd} />
                            </linearGradient>
                        </defs>
                        <polygon
                            points="50,3 97,25 97,75 50,97 3,75 3,25"
                            fill={`url(#hexFill-${node.id})`}
                            stroke={`url(#hexStroke-${node.id})`}
                            strokeWidth="3.5"
                            strokeLinejoin="round"
                        />
                    </svg>
                    <div className={styles.iconContainer}>
                        <img
                            src={node.icon}
                            alt={`Module Section ${node.id + 1}`}
                            className={`${styles.icon}${isCompleted ? ` ${styles.iconCompleted}` : ""}`}
                        />
                    </div>
                </div>
                <p className={styles.nodeLabel}>{node.label}</p>
            </div>
        );
    };

    return (
        <div className={styles.container}>
            <div className={styles.modulesRowTop}>{firstRow.map(renderNode)}</div>
            <div className={styles.modulesRowBottom}>{secondRow.map(renderNode)}</div>
        </div>
    );
};

export default CourseModulesPath;
