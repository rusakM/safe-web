import React, { useRef, useState } from "react";
import { useTranslate } from "@tolgee/react";
import type { IQuestionComponentProps } from "../questions.types";
import type { IIndexedQuestion } from "../../../types/course";
import { resolveCourseMediaUrl } from "../../../helpers/course-media";
import styles from "../questions.module.scss";

const ContentVideo: React.FC<IQuestionComponentProps> = ({ group, question }) => {
    const { t } = useTranslate();
    const item: IIndexedQuestion | undefined =
        group?.items?.[0] || (question ? { ...question, questionIndex: question.questionNumber ?? 0 } : undefined);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const [isPlaying, setIsPlaying] = useState<boolean>(false);

    if (!item) {
        return null;
    }

    const videoMedia = item.media?.find(
        (m) =>
            m.type === "VIDEO" ||
            m.type?.toString() === "VIDEO" ||
            m.url?.endsWith(".mp4") ||
            m.url?.includes("youtube")
    ) || item.media?.[0];

    const videoSrc = resolveCourseMediaUrl(videoMedia);

    const handleTogglePlay = () => {
        if (!videoRef.current) {
            return;
        }

        if (videoRef.current.paused) {
            videoRef.current.play().then(() => {
                setIsPlaying(true);
            }).catch(() => {
                // Autoplay / play policy fallback
                setIsPlaying(false);
            });
        } else {
            videoRef.current.pause();
            setIsPlaying(false);
        }
    };

    return (
        <div className={styles.videoWrapper}>
            <div className={styles.videoContainer}>
                <video
                    ref={videoRef}
                    src={videoSrc}
                    className={styles.videoElement}
                    playsInline
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onEnded={() => setIsPlaying(false)}
                />

                <button
                    type="button"
                    className={styles.playButton}
                    onClick={handleTogglePlay}
                    aria-label={isPlaying ? "Pauza" : "Odtwórz wideo"}
                >
                    {isPlaying ? (
                        <div className={styles.pauseIcon}>
                            <span />
                            <span />
                        </div>
                    ) : (
                        <div className={styles.playTriangle} />
                    )}
                </button>
            </div>

            <article className={styles.questionBlock}>
                {item.question && (
                    <h2 className={styles.contentHeading}>{t(item.question)}</h2>
                )}
                {item.description && (
                    <p className={styles.questionDescription}>{t(item.description)}</p>
                )}
            </article>
        </div>
    );
};

export default ContentVideo;
