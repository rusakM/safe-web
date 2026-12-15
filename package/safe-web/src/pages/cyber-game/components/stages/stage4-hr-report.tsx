import {
    useCallback,
    useState,
    type ChangeEvent,
    type FC,
    type KeyboardEvent,
} from "react";
import { useTranslate } from "@tolgee/react";

import Popup from "../../../../components/popup/popup";
import PrimaryButton from "../../../../components/primary-button/primary-button";
import TextInput from "../../../../components/text-input/text-input";
import { submitStage4Report } from "../../../../helpers/cyber-game.api";
import type { ICyberGameSessionState } from "../../../../types/cyber-game";
import type { IOsShellActions } from "../os-shell/os-shell";
import {
    extractStageErrorFeedbackKey,
    resolveStageFeedback,
} from "./stage-feedback";
import styles from "./stage4-hr-report.module.scss";

export interface IStage4HrReportProps {
    osActions: IOsShellActions;
    onSessionUpdate: (session: ICyberGameSessionState) => void;
    onStageComplete: (
        session: ICyberGameSessionState,
        bannerMessage: string
    ) => void;
    onForbiddenError?: (error: unknown) => boolean;
}

type TCyberbullyingCategoryId =
    | "flaming"
    | "exclusion"
    | "outing"
    | "cyberstalking"
    | "denigration";

interface ICategoryOptionConfig {
    id: TCyberbullyingCategoryId;
    titleKey: string;
    titleFallback: string;
    descKey: string;
    descFallback: string;
}

const CYBERBULLYING_CATEGORIES: readonly ICategoryOptionConfig[] = [
    {
        id: "flaming",
        titleKey: "cyberGame.stage4.categories.flaming.title",
        titleFallback: "Flaming",
        descKey: "cyberGame.stage4.categories.flaming.desc",
        descFallback:
            "Public, heated arguments using aggressive slurs or explicit insults in group chats.",
    },
    {
        id: "exclusion",
        titleKey: "cyberGame.stage4.categories.exclusion.title",
        titleFallback: "Exclusion",
        descKey: "cyberGame.stage4.categories.exclusion.desc",
        descFallback:
            "Deliberately shutting a colleague out of private channels, project files, and team meetings.",
    },
    {
        id: "outing",
        titleKey: "cyberGame.stage4.categories.outing.title",
        titleFallback: "Outing",
        descKey: "cyberGame.stage4.categories.outing.desc",
        descFallback:
            "Exposing someone's private personal secrets or confidential health/family details without consent.",
    },
    {
        id: "cyberstalking",
        titleKey: "cyberGame.stage4.categories.cyberstalking.title",
        titleFallback: "Cyberstalking",
        descKey: "cyberGame.stage4.categories.cyberstalking.desc",
        descFallback:
            "Persistent cross-platform surveillance, tracking physical whereabouts, or making violent threats.",
    },
    {
        id: "denigration",
        titleKey: "cyberGame.stage4.categories.denigration.title",
        titleFallback: "Denigration",
        descKey: "cyberGame.stage4.categories.denigration.desc",
        descFallback:
            "Publishing fabricated rumors or doctored memes publicly to destroy someone's reputation.",
    },
];

const Stage4HrReport: FC<IStage4HrReportProps> = ({
    osActions,
    onSessionUpdate,
    onStageComplete,
    onForbiddenError,
}) => {
    const { t } = useTranslate();

    const [isOpen, setIsOpen] = useState<boolean>(false);
    const [category, setCategory] = useState<TCyberbullyingCategoryId | "">("");
    const [fakeHandle, setFakeHandle] = useState<string>("");
    const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

    const handleOpenHrChat = useCallback(() => {
        osActions.openApp("teamchat");
        setIsOpen(false);
    }, [osActions]);

    const handleHandleChange = (event?: ChangeEvent<HTMLInputElement>) => {
        setFakeHandle(event?.target.value ?? "");
        if (feedbackMessage) {
            setFeedbackMessage(null);
        }
    };

    const handleSubmit = useCallback(async () => {
        if (isSubmitting) {
            return;
        }

        if (!category) {
            setFeedbackMessage(
                resolveStageFeedback(
                    "cyberGame.stage4.categoryEmpty",
                    t,
                    "cyberGame.stage4.categoryEmpty"
                )
            );
            return;
        }

        const trimmedHandle = fakeHandle.trim();
        if (!trimmedHandle) {
            setFeedbackMessage(
                resolveStageFeedback(
                    "cyberGame.stage4.handleEmpty",
                    t,
                    "cyberGame.stage4.handleEmpty"
                )
            );
            return;
        }

        setIsSubmitting(true);
        setFeedbackMessage(null);

        try {
            const response = await submitStage4Report({
                category,
                fakeHandle: trimmedHandle,
            });

            if (!response.valid) {
                onSessionUpdate(response.session);
                setFeedbackMessage(
                    resolveStageFeedback(
                        response.feedbackKey,
                        t,
                        "cyberGame.stage4.invalidHandle"
                    )
                );
                return;
            }

            setFeedbackMessage(null);
            setIsOpen(false);
            onStageComplete(
                response.session,
                t(
                    "cyberGame.stage4.successBanner",
                    "Confidential HR report submitted! Exclusion & impersonation documented — advancing to 15:00."
                )
            );
        } catch (error) {
            if (onForbiddenError?.(error)) {
                return;
            }
            const errKey = extractStageErrorFeedbackKey(error);
            setFeedbackMessage(
                resolveStageFeedback(
                    errKey,
                    t,
                    "cyberGame.stage4.invalidHandle"
                )
            );
        } finally {
            setIsSubmitting(false);
        }
    }, [
        category,
        fakeHandle,
        isSubmitting,
        onForbiddenError,
        onSessionUpdate,
        onStageComplete,
        t,
    ]);

    const handleInputKeyDown = (event?: KeyboardEvent<HTMLInputElement>) => {
        if (event?.key === "Enter") {
            void handleSubmit();
        }
    };

    return (
        <>
            <PrimaryButton
                color="violet"
                onClick={() => {
                    setFeedbackMessage(null);
                    setIsOpen(true);
                }}
            >
                {t(
                    "cyberGame.stage4.triggerButton",
                    "HR Investigation Report (13:30)"
                )}
            </PrimaryButton>

            <Popup
                visible={isOpen}
                onClose={() => setIsOpen(false)}
                showCloseButton={true}
                additionalPopupClasses={styles.modalBox}
                ariaLabelledBy="stage4-hr-report-title"
            >
                <div
                    className={styles.panelBody}
                    data-testid="stage4-hr-report"
                >
                    <div className={styles.headerRow}>
                        <span className={styles.stageBadge}>
                            {t(
                                "cyberGame.stage4.badge",
                                "Stage 4 — Workplace Cyberbullying Investigation"
                            )}
                        </span>
                        <h2
                            id="stage4-hr-report-title"
                            className={styles.title}
                        >
                            {t(
                                "cyberGame.stage4.title",
                                "HR Investigation Report"
                            )}
                        </h2>
                    </div>

                    <p className={styles.instruction}>
                        {t(
                            "cyberGame.stage4.instruction",
                            "Review team_chat_export_raw.txt in TeamChat (#hr-investigation-log) to classify the primary cyberbullying pattern targeting Maja Nowak and pinpoint the impersonating handle."
                        )}
                    </p>

                    <div className={styles.quickActionRow}>
                        <button
                            type="button"
                            className={styles.quickActionButton}
                            onClick={handleOpenHrChat}
                        >
                            {t(
                                "cyberGame.stage4.openChatButton",
                                "Open HR Chat Log"
                            )}
                        </button>
                    </div>

                    <section className={styles.sectionCard}>
                        <h3 className={styles.sectionTitle}>
                            {t(
                                "cyberGame.stage4.categoryHeading",
                                "1. Primary Cyberbullying Category"
                            )}
                        </h3>
                        <div
                            className={styles.optionList}
                            role="radiogroup"
                            aria-label={t(
                                "cyberGame.stage4.categoryHeading",
                                "1. Primary Cyberbullying Category"
                            )}
                        >
                            {CYBERBULLYING_CATEGORIES.map((option) => {
                                const isSelected = category === option.id;
                                return (
                                    <button
                                        key={option.id}
                                        type="button"
                                        role="radio"
                                        aria-checked={isSelected}
                                        disabled={isSubmitting}
                                        className={`${styles.optionButton} ${
                                            isSelected
                                                ? styles.optionButtonSelected
                                                : ""
                                        }`}
                                        onClick={() => {
                                            setCategory(option.id);
                                            if (feedbackMessage) {
                                                setFeedbackMessage(null);
                                            }
                                        }}
                                    >
                                        <span
                                            className={styles.radioDot}
                                            aria-hidden="true"
                                        />
                                        <span className={styles.optionText}>
                                            <span className={styles.optionTitle}>
                                                {t(
                                                    option.titleKey,
                                                    option.titleFallback
                                                )}
                                            </span>
                                            <span className={styles.optionDesc}>
                                                {t(
                                                    option.descKey,
                                                    option.descFallback
                                                )}
                                            </span>
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </section>

                    <section className={styles.sectionCard}>
                        <label className={styles.inputGroup}>
                            <span className={styles.fieldLabel}>
                                {t(
                                    "cyberGame.stage4.handleLabel",
                                    "2. Impersonating / Fake Handle"
                                )}
                            </span>
                            <span className={styles.fieldHint}>
                                {t(
                                    "cyberGame.stage4.handleHint",
                                    "Enter the exact spoofed handle used in the late-night abusive DMs."
                                )}
                            </span>
                            <TextInput
                                name="stage4FakeHandle"
                                value={fakeHandle}
                                onChange={handleHandleChange}
                                onKeyDown={handleInputKeyDown}
                                placeholder={t(
                                    "cyberGame.stage4.handlePlaceholder",
                                    "e.g. @Art_Dirrector"
                                )}
                                error={Boolean(feedbackMessage)}
                                disabled={isSubmitting}
                            />
                        </label>
                    </section>

                    {feedbackMessage && (
                        <p className={styles.errorAlert} role="alert">
                            {feedbackMessage}
                        </p>
                    )}

                    <div className={styles.footerActions}>
                        <PrimaryButton
                            color="violet"
                            increaseHorizontalPadding={true}
                            onClick={() => void handleSubmit()}
                            disabled={isSubmitting}
                        >
                            {t(
                                "cyberGame.stage4.submitButton",
                                "Send Confidential HR Report"
                            )}
                        </PrimaryButton>
                    </div>
                </div>
            </Popup>
        </>
    );
};

export default Stage4HrReport;
