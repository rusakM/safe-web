import { useMemo, useState, type FC } from "react";
import { useTranslate } from "@tolgee/react";

import type { TCyberGameStage } from "../../../../types/cyber-game";
import { SOCIAL_POSTS, type ISocialPost } from "../../data/social-dash.data";
import { downloadAssetUrl } from "../../utils/download";
import styles from "./socialdash-app.module.scss";

export interface ISocialDashAppProps {
    currentStage: TCyberGameStage;
}

const SocialDashApp: FC<ISocialDashAppProps> = ({ currentStage }) => {
    const { t } = useTranslate();
    const [failedImageIds, setFailedImageIds] = useState<ReadonlySet<string>>(
        () => new Set()
    );

    const visiblePosts = useMemo<ISocialPost[]>(() => {
        return SOCIAL_POSTS.filter((post) => post.unlockStage <= currentStage).sort(
            (a, b) => b.unlockStage - a.unlockStage
        );
    }, [currentStage]);

    const hasCrisisPost = visiblePosts.some((post) => post.isCrisis);

    const handleImageError = (postId: string) => {
        setFailedImageIds((prev) => {
            if (prev.has(postId)) {
                return prev;
            }
            const next = new Set(prev);
            next.add(postId);
            return next;
        });
    };

    return (
        <div className={styles.socialDashApp} data-testid="socialdash-app">
            <header className={styles.feedHeader}>
                <h2 className={styles.feedTitle}>
                    {t("cyberGame.os.socialdash.title", "SocialDash — Brand Monitor")}
                </h2>
            </header>

            {hasCrisisPost && (
                <div className={styles.crisisBanner} role="alert">
                    <span className={styles.crisisTitle}>
                        {t(
                            "cyberGame.os.socialdash.crisisAlertTitle",
                            "Viral Disinformation Alert"
                        )}
                    </span>
                    <p className={styles.crisisText}>
                        {t(
                            "cyberGame.os.socialdash.crisisAlertDesc",
                            "A viral post accusing TrendStore of toxic dumping is spreading rapidly. Inspect author metadata and image evidence using the CRAP test."
                        )}
                    </p>
                </div>
            )}

            <div className={styles.postsFeed}>
                {visiblePosts.map((post) => {
                    const isImageFallback = failedImageIds.has(post.id);
                    return (
                        <article
                            key={post.id}
                            className={`${styles.postCard} ${
                                post.isCrisis ? styles.postCardCrisis : ""
                            }`}
                        >
                            <header className={styles.postHeader}>
                                <div className={styles.authorIdentity}>
                                    <div className={styles.authorNameRow}>
                                        <span className={styles.authorDisplayName}>
                                            {post.author.displayName}
                                        </span>
                                        <span className={styles.authorHandle}>
                                            {post.author.handle}
                                        </span>
                                        {post.author.verified ? (
                                            <span className={styles.verifiedBadge}>
                                                {t(
                                                    "cyberGame.os.socialdash.verified",
                                                    "Verified"
                                                )}
                                            </span>
                                        ) : (
                                            <span className={styles.unverifiedBadge}>
                                                {t(
                                                    "cyberGame.os.socialdash.unverified",
                                                    "Unverified"
                                                )}
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <span className={styles.postTimestamp}>{post.timestamp}</span>
                            </header>

                            <p className={styles.postContent}>{post.content}</p>

                            <div className={styles.authorMetaPanel}>
                                <div className={styles.metaItem}>
                                    <span className={styles.metaKey}>
                                        {t(
                                            "cyberGame.os.socialdash.accountAge",
                                            "Account age:"
                                        )}
                                    </span>
                                    <span>
                                        {post.author.accountAgeDays}{" "}
                                        {t("cyberGame.os.socialdash.days", "days")}
                                    </span>
                                </div>
                                <div className={styles.metaItem}>
                                    <span className={styles.metaKey}>
                                        {t(
                                            "cyberGame.os.socialdash.followers",
                                            "Followers:"
                                        )}
                                    </span>
                                    <span>{post.author.followersCount.toLocaleString()}</span>
                                </div>
                                <div className={styles.metaItem}>
                                    <span className={styles.metaKey}>
                                        {t(
                                            "cyberGame.os.socialdash.sourcesCited",
                                            "Sources cited:"
                                        )}
                                    </span>
                                    <span>
                                        {post.author.sourcesCited
                                            ? t("cyberGame.os.socialdash.yes", "Yes")
                                            : t("cyberGame.os.socialdash.none", "None")}
                                    </span>
                                </div>
                                <div className={styles.bioRow}>
                                    <span className={styles.metaKey}>
                                        {t("cyberGame.os.socialdash.bio", "Bio:")}{" "}
                                    </span>
                                    <span>{post.author.bio}</span>
                                </div>
                            </div>

                            {post.imageUrl && (
                                <div className={styles.mediaBox}>
                                    {isImageFallback ? (
                                        <div
                                            className={styles.imageFallback}
                                            role="img"
                                            aria-label={post.imageAlt ?? post.imageDownloadFilename}
                                        >
                                            <span className={styles.fallbackTitle}>
                                                {t(
                                                    "cyberGame.os.socialdash.evidencePreview",
                                                    "Attached Photo Evidence"
                                                )}
                                            </span>
                                            <span className={styles.fallbackSub}>
                                                {post.imageDownloadFilename ?? post.imageUrl}
                                            </span>
                                        </div>
                                    ) : (
                                        <img
                                            src={post.imageUrl}
                                            alt={post.imageAlt ?? ""}
                                            className={styles.postImage}
                                            onError={() => handleImageError(post.id)}
                                        />
                                    )}

                                    {post.imageDownloadFilename && (
                                        <div className={styles.mediaActions}>
                                            <span className={styles.mediaFilename}>
                                                {post.imageDownloadFilename}
                                            </span>
                                            <button
                                                type="button"
                                                className={styles.downloadButton}
                                                onClick={() =>
                                                    downloadAssetUrl(
                                                        post.imageUrl!,
                                                        post.imageDownloadFilename!
                                                    )
                                                }
                                            >
                                                {t(
                                                    "cyberGame.os.socialdash.downloadPhoto",
                                                    "Download"
                                                )}{" "}
                                                {post.imageDownloadFilename}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}

                            <footer className={styles.metricsRow}>
                                <span>
                                    <span className={styles.metricBadge}>
                                        {post.sharesCount.toLocaleString()}
                                    </span>{" "}
                                    {t("cyberGame.os.socialdash.shares", "Shares")}
                                </span>
                                <span>
                                    <span className={styles.metricBadge}>
                                        {post.commentsCount.toLocaleString()}
                                    </span>{" "}
                                    {t("cyberGame.os.socialdash.comments", "Comments")}
                                </span>
                                <span>
                                    <span className={styles.metricBadge}>
                                        {post.likesCount.toLocaleString()}
                                    </span>{" "}
                                    {t("cyberGame.os.socialdash.likes", "Likes")}
                                </span>
                            </footer>
                        </article>
                    );
                })}
            </div>
        </div>
    );
};

export default SocialDashApp;
