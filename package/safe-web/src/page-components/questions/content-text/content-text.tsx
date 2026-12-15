import React from "react";
import { useTranslate } from "@tolgee/react";
import type { IQuestionComponentProps } from "../questions.types";
import type { IIndexedQuestion } from "../../../types/course";
import { resolveCourseMediaUrl } from "../../../helpers/course-media";
import styles from "../questions.module.scss";

const ContentText: React.FC<IQuestionComponentProps> = ({ group, question }) => {
    const { t } = useTranslate();
    const items: IIndexedQuestion[] =
        group?.items || (question ? [{ ...question, questionIndex: question.questionNumber ?? 0 }] : []);

    const hasPhotos = items.some((item) =>
        item.media?.some(
            (m) =>
                m.type === "PHOTO" ||
                m.type?.toString() === "PHOTO" ||
                Boolean(m.url)
        )
    );

    const allPhotos = items.flatMap((item) =>
        (item.media || []).filter(
            (m) =>
                m.type === "PHOTO" ||
                m.type?.toString() === "PHOTO" ||
                Boolean(m.url)
        )
    );

    if (!hasPhotos) {
        return (
            <div className={styles.textOnlyWrapper}>
                {items.map((item, idx) => (
                    <article key={`content-text-${item.questionIndex ?? idx}`} className={styles.questionBlock}>
                        {item.question && (
                            <h2 className={styles.contentHeading}>{t(item.question)}</h2>
                        )}
                        {item.description && (
                            <p className={styles.questionDescription}>{t(item.description)}</p>
                        )}
                    </article>
                ))}
            </div>
        );
    }

    return (
        <div className={styles.textWithPicturesContainer}>
            <div className={styles.textContentCol}>
                {items.map((item, idx) => (
                    <article key={`content-text-col-${item.questionIndex ?? idx}`} className={styles.questionBlock}>
                        {item.question && (
                            <h2 className={styles.contentHeading}>{t(item.question)}</h2>
                        )}
                        {item.description && (
                            <p className={styles.questionDescription}>{t(item.description)}</p>
                        )}
                    </article>
                ))}
            </div>

            <div className={styles.picturesCol}>
                {allPhotos.map((photo, pIdx) => {
                    const resolvedSrc = resolveCourseMediaUrl(photo);
                    return (
                        <img
                            key={`content-photo-${pIdx}`}
                            src={resolvedSrc}
                            alt={photo.name || `Card illustration ${pIdx + 1}`}
                            className={styles.contentCardImage}
                        />
                    );
                })}
            </div>
        </div>
    );
};

export default ContentText;
