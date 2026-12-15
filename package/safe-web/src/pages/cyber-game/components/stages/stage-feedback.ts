type TTranslateFn = (key: string, defaultValue?: string) => string;

const FEEDBACK_FALLBACKS: Record<string, string> = {
    "cyberGame.stage1.passphrase.empty":
        "Enter the 4-word passphrase decoded from the 5x5 grid.",
    "cyberGame.stage1.passphrase.invalid":
        "Incorrect 4-word passphrase. Double-check the 5x5 grid coordinates on Page 3 of Security Policy 2026.",
    "cyberGame.stage1.mfa.empty":
        "Enter the 6-digit code from your authenticator app.",
    "cyberGame.stage1.mfa.invalid":
        "Invalid 6-digit authenticator code. Wait for the next TOTP refresh and try again.",
    "cyberGame.stage2.payWarning":
        "Social engineering trap! Paying this urgent request would wire $18,450.00 to a look-alike attacker domain. Compare the sender domain and bank details in CloudDrive -> Finance.",
    "cyberGame.stage2.domainEmpty":
        "Enter the fraudulent sender domain from the urgent invoice email.",
    "cyberGame.stage2.legitDomain":
        "Careful! eco-packaging.com is TrendStore's legitimate supplier domain. Inspect the urgent email's sender address closely for a typosquatted character.",
    "cyberGame.stage2.invalidDomain":
        "That is not the fraudulent sender domain from the urgent invoice email. Check the From address carefully.",
    "cyberGame.stage3.invalidCrap":
        "Incomplete CRAP analysis. Review all four violated criteria (Currency, Reliability, Authority, Purpose) on Security Policy Page 4.",
    "cyberGame.stage3.invalidYear":
        "Incorrect original photo year. Download the evidence photo and verify its historical origin using Reverse Image Search.",
    "cyberGame.stage3.invalidStatement":
        "That PR statement does not effectively refute the disinformation. Choose the factual correction citing the photo's true origin and lack of source authority.",
};

const BACKEND_KEY_TO_TOLGEE_KEY: Record<string, string> = {
    "cyberGame.stage1.feedback.invalidPassphrase": "cyberGame.stage1.passphrase.invalid",
    "cyberGame.stage1.feedback.invalidMfa": "cyberGame.stage1.mfa.invalid",
    "cyberGame.stage2.feedback.paidScammer": "cyberGame.stage2.payWarning",
    "cyberGame.stage2.feedback.blockedLegitDomain": "cyberGame.stage2.legitDomain",
    "cyberGame.stage2.feedback.invalidDomain": "cyberGame.stage2.invalidDomain",
    "cyberGame.stage3.feedback.invalidCrap": "cyberGame.stage3.invalidCrap",
    "cyberGame.stage3.feedback.invalidYear": "cyberGame.stage3.invalidYear",
    "cyberGame.stage3.feedback.invalidStatement": "cyberGame.stage3.invalidStatement",
    INVALID_PASSPHRASE: "cyberGame.stage1.passphrase.invalid",
    INVALID_MFA: "cyberGame.stage1.mfa.invalid",
    INVALID_TOTP: "cyberGame.stage1.mfa.invalid",
    STAGE2_PAY_WARNING: "cyberGame.stage2.payWarning",
    PAY_TRAP: "cyberGame.stage2.payWarning",
    LEGIT_DOMAIN: "cyberGame.stage2.legitDomain",
    STAGE2_LEGIT_DOMAIN: "cyberGame.stage2.legitDomain",
    INVALID_DOMAIN: "cyberGame.stage2.invalidDomain",
    STAGE2_INVALID_DOMAIN: "cyberGame.stage2.invalidDomain",
    INVALID_CRAP: "cyberGame.stage3.invalidCrap",
    STAGE3_INVALID_CRAP: "cyberGame.stage3.invalidCrap",
    INVALID_YEAR: "cyberGame.stage3.invalidYear",
    STAGE3_INVALID_YEAR: "cyberGame.stage3.invalidYear",
    INVALID_STATEMENT: "cyberGame.stage3.invalidStatement",
    STAGE3_INVALID_STATEMENT: "cyberGame.stage3.invalidStatement",
};

/**
 * Resolves a backend feedbackKey into a localized UI message with an English fallback.
 */
export function resolveStageFeedback(
    feedbackKey: string | undefined | null,
    t: TTranslateFn,
    defaultFallbackKey: string
): string {
    if (!feedbackKey) {
        return t(
            defaultFallbackKey,
            FEEDBACK_FALLBACKS[defaultFallbackKey] ?? "Verification failed. Please try again."
        );
    }

    const trimmed = feedbackKey.trim();
    const mappedKey =
        BACKEND_KEY_TO_TOLGEE_KEY[trimmed] ??
        BACKEND_KEY_TO_TOLGEE_KEY[trimmed.toUpperCase()] ??
        trimmed;

    if (FEEDBACK_FALLBACKS[mappedKey]) {
        return t(mappedKey, FEEDBACK_FALLBACKS[mappedKey]);
    }

    const lower = trimmed.toLowerCase();
    if (lower.includes("legit")) {
        return t("cyberGame.stage2.legitDomain", FEEDBACK_FALLBACKS["cyberGame.stage2.legitDomain"]);
    }
    if (lower.includes("pay") || lower.includes("paid")) {
        return t("cyberGame.stage2.payWarning", FEEDBACK_FALLBACKS["cyberGame.stage2.payWarning"]);
    }
    if (lower.includes("domain")) {
        return t("cyberGame.stage2.invalidDomain", FEEDBACK_FALLBACKS["cyberGame.stage2.invalidDomain"]);
    }
    if (lower.includes("crap")) {
        return t("cyberGame.stage3.invalidCrap", FEEDBACK_FALLBACKS["cyberGame.stage3.invalidCrap"]);
    }
    if (lower.includes("year")) {
        return t("cyberGame.stage3.invalidYear", FEEDBACK_FALLBACKS["cyberGame.stage3.invalidYear"]);
    }
    if (lower.includes("statement")) {
        return t("cyberGame.stage3.invalidStatement", FEEDBACK_FALLBACKS["cyberGame.stage3.invalidStatement"]);
    }
    if (lower.includes("mfa") || lower.includes("totp")) {
        return t("cyberGame.stage1.mfa.invalid", FEEDBACK_FALLBACKS["cyberGame.stage1.mfa.invalid"]);
    }
    if (lower.includes("passphrase") || lower.includes("password")) {
        return t("cyberGame.stage1.passphrase.invalid", FEEDBACK_FALLBACKS["cyberGame.stage1.passphrase.invalid"]);
    }

    return t(
        defaultFallbackKey,
        FEEDBACK_FALLBACKS[defaultFallbackKey] ?? "Verification failed. Please try again."
    );
}

/**
 * Extracts a feedbackKey from an API error payload if present.
 */
export function extractStageErrorFeedbackKey(error: unknown): string | null {
    if (typeof error !== "object" || error === null) {
        return null;
    }
    const candidate = error as Record<string, unknown>;
    if (typeof candidate.feedbackKey === "string" && candidate.feedbackKey.trim()) {
        return candidate.feedbackKey;
    }
    return null;
}
