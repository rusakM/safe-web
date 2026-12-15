import {
    useCallback,
    useState,
    type ChangeEvent,
    type FC,
    type KeyboardEvent,
} from "react";
import { useTranslate } from "@tolgee/react";

import Checkbox from "../../../../components/checkbox/checkbox";
import Popup from "../../../../components/popup/popup";
import PrimaryButton from "../../../../components/primary-button/primary-button";
import TextInput from "../../../../components/text-input/text-input";
import { constantsUrls } from "../../../../helpers/constants";
import { submitStage3Correction } from "../../../../helpers/cyber-game.api";
import type { ICyberGameSessionState } from "../../../../types/cyber-game";
import type { IOsShellActions } from "../os-shell/os-shell";
import {
    extractStageErrorFeedbackKey,
    resolveStageFeedback,
} from "./stage-feedback";
import styles from "./stage3-pr-module.module.scss";

export interface IStage3PrModuleProps {
    osActions: IOsShellActions;
    onSessionUpdate: (session: ICyberGameSessionState) => void;
    onStageComplete: (
        session: ICyberGameSessionState,
        bannerMessage: string
    ) => void;
    onForbiddenError?: (error: unknown) => boolean;
}

type TCrapCriterionId = "currency" | "reliability" | "authority" | "purpose";

interface ICrapCriterionConfig {
    id: TCrapCriterionId;
    titleKey: string;
    titleFallback: string;
    descKey: string;
    descFallback: string;
}

interface IStatementOptionConfig {
    id: string;
    labelKey: string;
    labelFallback: string;
}

const CRAP_CRITERIA: readonly ICrapCriterionConfig[] = [
    {
        id: "currency",
        titleKey: "cyberGame.stage3.crap.currency.title",
        titleFallback: "Currency",
        descKey: "cyberGame.stage3.crap.currency.desc",
        descFallback:
            "Checks whether the image or claim is current rather than recycled from an old event.",
    },
    {
        id: "reliability",
        titleKey: "cyberGame.stage3.crap.reliability.title",
        titleFallback: "Reliability",
        descKey: "cyberGame.stage3.crap.reliability.desc",
        descFallback:
            "Evaluates if verifiable evidence, lab data, or credible primary sources support the accusation.",
    },
    {
        id: "authority",
        titleKey: "cyberGame.stage3.crap.authority.title",
        titleFallback: "Authority",
        descKey: "cyberGame.stage3.crap.authority.desc",
        descFallback:
            "Verifies the author's credentials, account age, verification status, and institutional standing.",
    },
    {
        id: "purpose",
        titleKey: "cyberGame.stage3.crap.purpose.title",
        titleFallback: "Purpose",
        descKey: "cyberGame.stage3.crap.purpose.desc",
        descFallback:
            "Identifies whether the post informs objectively or uses outrage to manipulate public sentiment.",
    },
];

const STATEMENT_OPTIONS: readonly IStatementOptionConfig[] = [
    {
        id: "deny_without_proof",
        labelKey: "cyberGame.stage3.statements.denyWithoutProof",
        labelFallback:
            "Issue a generic denial without citing photo origin or source.",
    },
    {
        id: "factual_correction_2015",
        labelKey: "cyberGame.stage3.statements.factualCorrection",
        labelFallback:
            "Publish factual correction proving the photo originates from an unrelated chemical disaster and highlighting the unverified source's lack of authority.",
    },
    {
        id: "delete_and_ignore",
        labelKey: "cyberGame.stage3.statements.deleteAndIgnore",
        labelFallback:
            "Disable comments and wait for the backlash to fade.",
    },
];

const Stage3PrModule: FC<IStage3PrModuleProps> = ({
    osActions,
    onSessionUpdate,
    onStageComplete,
    onForbiddenError,
}) => {
    const { t } = useTranslate();

    const [isOpen, setIsOpen] = useState<boolean>(false);
    const [selectedCrap, setSelectedCrap] = useState<TCrapCriterionId[]>([]);
    const [originalYear, setOriginalYear] = useState<string>("");
    const [statementId, setStatementId] = useState<string>(
        STATEMENT_OPTIONS[0].id
    );
    const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

    const handleOpenSocialDash = useCallback(() => {
        osActions.openApp("socialdash");
        setIsOpen(false);
    }, [osActions]);

    const handleToggleCrap = (criterionId: TCrapCriterionId) => {
        setSelectedCrap((prev) =>
            prev.includes(criterionId)
                ? prev.filter((item) => item !== criterionId)
                : [...prev, criterionId]
        );
        if (feedbackMessage) {
            setFeedbackMessage(null);
        }
    };

    const handleYearChange = (event?: ChangeEvent<HTMLInputElement>) => {
        setOriginalYear(event?.target.value ?? "");
        if (feedbackMessage) {
            setFeedbackMessage(null);
        }
    };

    const handleSubmit = useCallback(async () => {
        if (isSubmitting) {
            return;
        }

        const trimmedYear = originalYear.trim();
        if (!/^\d{4}$/.test(trimmedYear)) {
            setFeedbackMessage(
                t(
                    "cyberGame.stage3.yearFormatError",
                    "Enter the 4-digit original photo year (YYYY) found via Reverse Image Search."
                )
            );
            return;
        }

        const parsedYear = Number.parseInt(trimmedYear, 10);

        setIsSubmitting(true);
        setFeedbackMessage(null);

        try {
            const response = await submitStage3Correction({
                crapViolations: selectedCrap,
                originalYear: parsedYear,
                statementId,
            });

            if (!response.valid) {
                onSessionUpdate(response.session);
                setFeedbackMessage(
                    resolveStageFeedback(
                        response.feedbackKey,
                        t,
                        "cyberGame.stage3.invalidStatement"
                    )
                );
                return;
            }

            setFeedbackMessage(null);
            setIsOpen(false);
            onStageComplete(
                response.session,
                t(
                    "cyberGame.stage3.successBanner",
                    "Official CRAP-verified correction published! Disinformation contained — advancing to 13:30."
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
                    "cyberGame.stage3.invalidStatement"
                )
            );
        } finally {
            setIsSubmitting(false);
        }
    }, [
        isSubmitting,
        onForbiddenError,
        onSessionUpdate,
        onStageComplete,
        originalYear,
        selectedCrap,
        statementId,
        t,
    ]);

    const handleYearKeyDown = (event?: KeyboardEvent<HTMLInputElement>) => {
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
                    "cyberGame.stage3.triggerButton",
                    "PR Crisis Correction (11:45)"
                )}
            </PrimaryButton>

            <Popup
                visible={isOpen}
                onClose={() => setIsOpen(false)}
                showCloseButton={true}
                additionalPopupClasses={styles.modalBox}
                ariaLabelledBy="stage3-pr-module-title"
            >
                <div
                    className={styles.panelBody}
                    data-testid="stage3-pr-module"
                >
                    <div className={styles.headerRow}>
                        <span className={styles.stageBadge}>
                            {t(
                                "cyberGame.stage3.badge",
                                "Stage 3 — OSINT & CRAP Verification"
                            )}
                        </span>
                        <h2
                            id="stage3-pr-module-title"
                            className={styles.title}
                        >
                            {t(
                                "cyberGame.stage3.title",
                                "PR Crisis Correction Module"
                            )}
                        </h2>
                    </div>

                    <p className={styles.instruction}>
                        {t(
                            "cyberGame.stage3.instruction",
                            "Investigate the viral accusation in SocialDash, download the attached photo for Reverse Image Search (Google Images / TinEye), flag all violated CRAP criteria, and publish an evidence-based correction."
                        )}
                    </p>

                    <div className={styles.quickActionRow}>
                        <button
                            type="button"
                            className={styles.quickActionButton}
                            onClick={handleOpenSocialDash}
                        >
                            {t(
                                "cyberGame.stage3.openSocialDashButton",
                                "Open SocialDash"
                            )}
                        </button>
                        <a
                            href={constantsUrls.CyberGame.cdnAssets(
                                "river-incident.jpg"
                            )}
                            download="river-incident.jpg"
                            className={styles.downloadLinkButton}
                        >
                            {t(
                                "cyberGame.stage3.downloadPhotoButton",
                                "Download Evidence Photo"
                            )}
                        </a>
                    </div>

                    <section className={styles.sectionCard}>
                        <h3 className={styles.sectionTitle}>
                            {t(
                                "cyberGame.stage3.crap.heading",
                                "1. Violated CRAP Criteria"
                            )}
                        </h3>
                        <div className={styles.crapList}>
                            {CRAP_CRITERIA.map((criterion) => (
                                <div
                                    key={criterion.id}
                                    className={styles.crapItem}
                                >
                                    <Checkbox
                                        checked={selectedCrap.includes(
                                            criterion.id
                                        )}
                                        disabled={isSubmitting}
                                        onChange={() =>
                                            handleToggleCrap(criterion.id)
                                        }
                                        label={
                                            <span
                                                className={styles.crapLabelText}
                                            >
                                                <span
                                                    className={
                                                        styles.crapCriterionTitle
                                                    }
                                                >
                                                    {t(
                                                        criterion.titleKey,
                                                        criterion.titleFallback
                                                    )}
                                                </span>
                                                <span
                                                    className={
                                                        styles.crapCriterionDesc
                                                    }
                                                >
                                                    {t(
                                                        criterion.descKey,
                                                        criterion.descFallback
                                                    )}
                                                </span>
                                            </span>
                                        }
                                    />
                                </div>
                            ))}
                        </div>
                    </section>

                    <section className={styles.sectionCard}>
                        <label className={styles.inputGroup}>
                            <span className={styles.fieldLabel}>
                                {t(
                                    "cyberGame.stage3.yearLabel",
                                    "2. Original Photo Year"
                                )}
                            </span>
                            <span className={styles.fieldHint}>
                                {t(
                                    "cyberGame.stage3.yearHint",
                                    "Year the viral river incident photo was originally taken (YYYY)."
                                )}
                            </span>
                            <TextInput
                                name="stage3OriginalYear"
                                value={originalYear}
                                onChange={handleYearChange}
                                onKeyDown={handleYearKeyDown}
                                inputMode="numeric"
                                pattern="[0-9]*"
                                maxLength={4}
                                placeholder={t(
                                    "cyberGame.stage3.yearPlaceholder",
                                    "YYYY"
                                )}
                                error={Boolean(feedbackMessage)}
                                disabled={isSubmitting}
                            />
                        </label>
                    </section>

                    <section className={styles.sectionCard}>
                        <h3 className={styles.sectionTitle}>
                            {t(
                                "cyberGame.stage3.statements.heading",
                                "3. Official PR Response"
                            )}
                        </h3>
                        <div
                            className={styles.statementList}
                            role="radiogroup"
                            aria-label={t(
                                "cyberGame.stage3.statements.heading",
                                "3. Official PR Response"
                            )}
                        >
                            {STATEMENT_OPTIONS.map((option) => {
                                const isSelected = statementId === option.id;
                                return (
                                    <button
                                        key={option.id}
                                        type="button"
                                        role="radio"
                                        aria-checked={isSelected}
                                        disabled={isSubmitting}
                                        className={`${styles.statementOption} ${
                                            isSelected
                                                ? styles.statementOptionSelected
                                                : ""
                                        }`}
                                        onClick={() => {
                                            setStatementId(option.id);
                                            if (feedbackMessage) {
                                                setFeedbackMessage(null);
                                            }
                                        }}
                                    >
                                        <span
                                            className={styles.statementRadioDot}
                                            aria-hidden="true"
                                        />
                                        <span>
                                            {t(
                                                option.labelKey,
                                                option.labelFallback
                                            )}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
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
                                "cyberGame.stage3.submitButton",
                                "Publish Official Correction"
                            )}
                        </PrimaryButton>
                    </div>
                </div>
            </Popup>
        </>
    );
};

export default Stage3PrModule;
