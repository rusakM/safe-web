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
    "cyberGame.stage4.categoryEmpty":
        "Select the primary cyberbullying category observed in the HR chat export.",
    "cyberGame.stage4.handleEmpty":
        "Enter the impersonating handle found in the HR chat export (e.g. @Handle).",
    "cyberGame.stage4.invalidCategory":
        "Incorrect cyberbullying category. Inspect team_chat_export_raw.txt for intentional isolation from #CoreDesign_Private, withheld briefs, and restricted Figma/calendar invites.",
    "cyberGame.stage4.realDirectorHandle":
        "Careful! @Art_Director (single 'r') is the real Art Director who was offline on PTO. Inspect the late-night abusive DMs closely for a look-alike handle.",
    "cyberGame.stage4.invalidHandle":
        "Incorrect handle. Check the DM sender handle in team_chat_export_raw.txt for a subtle double-letter impersonation.",
    "cyberGame.stage5.ipEmpty":
        "Enter the malicious IP address responsible for the unauthorized CEO database export.",
    "cyberGame.stage5.invalidTags":
        "Incomplete incident classification. Correlate @CEO_Marcus's TeamChat post (open airport cafe Wi-Fi without VPN), potential session hijacking (MITM), and the burst of failed logins (Credential Stuffing) in firewall_auth_logs.csv.",
    "cyberGame.stage5.whitelistedIp":
        "Careful! That IP belongs to TrendStore's authorized corporate allowlist (corporate_whitelist_ips.txt). Look for a successful login from an external non-whitelisted IP.",
    "cyberGame.stage5.invalidIp":
        "That is not the malicious IP behind the unauthorized DB_EXPORT_START action. Filter firewall_auth_logs.csv by SUCCESS and compare against corporate_whitelist_ips.txt.",
    "cyberGame.stage6.scarewareError":
        "Critical Error! Clicking 'SCAN AND FIX NOW' triggered a disguised malware dropper. Read Emergency_Incident_Response_Legend.pdf carefully and ignore fake scareware pop-ups.",
    "cyberGame.stage6.ransomPaymentError":
        "Critical Error! Paying ransom never guarantees decryption and funds extortionists. Follow the containment steps in Emergency_Incident_Response_Legend.pdf.",
    "cyberGame.stage6.lateralMovementError":
        "Critical Error! Restoring backups before disconnecting the network allowed ransomware to spread laterally and encrypt clean backups!",
    "cyberGame.stage6.wrongCommandError":
        "Incorrect containment command or wrong sequence. Decode the 4 highlighted keywords from the ransom note using Emergency_Incident_Response_Legend.pdf.",
    "cyberGame.stage6.incompleteCertReport":
        "Incomplete CERT/CSIRT report. Provide the affected asset, select all 3 containment actions taken, and write an incident summary of at least 10 characters.",
    "cyberGame.stage6.timeoutBsod":
        "Time expired (00:00)! Uncontained ransomware caused a critical system failure. TrendStore OS must reboot to 09:00.",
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
    "cyberGame.stage4.feedback.invalidCategory": "cyberGame.stage4.invalidCategory",
    "cyberGame.stage4.feedback.realDirectorHandle": "cyberGame.stage4.realDirectorHandle",
    "cyberGame.stage4.feedback.invalidHandle": "cyberGame.stage4.invalidHandle",
    "cyberGame.stage5.feedback.invalidTags": "cyberGame.stage5.invalidTags",
    "cyberGame.stage5.feedback.whitelistedIp": "cyberGame.stage5.whitelistedIp",
    "cyberGame.stage5.feedback.invalidIp": "cyberGame.stage5.invalidIp",
    "cyberGame.stage6.feedback.scarewareError": "cyberGame.stage6.scarewareError",
    "cyberGame.stage6.feedback.ransomPaymentError": "cyberGame.stage6.ransomPaymentError",
    "cyberGame.stage6.feedback.lateralMovementError": "cyberGame.stage6.lateralMovementError",
    "cyberGame.stage6.feedback.wrongCommandError": "cyberGame.stage6.wrongCommandError",
    "cyberGame.stage6.feedback.incompleteCertReport": "cyberGame.stage6.incompleteCertReport",
    "cyberGame.stage6.feedback.timeoutBsod": "cyberGame.stage6.timeoutBsod",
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
    INVALID_CATEGORY: "cyberGame.stage4.invalidCategory",
    REAL_DIRECTOR_HANDLE: "cyberGame.stage4.realDirectorHandle",
    INVALID_HANDLE: "cyberGame.stage4.invalidHandle",
    INVALID_TAGS: "cyberGame.stage5.invalidTags",
    WHITELISTED_IP: "cyberGame.stage5.whitelistedIp",
    INVALID_IP: "cyberGame.stage5.invalidIp",
    SCAREWARE_ERROR: "cyberGame.stage6.scarewareError",
    RANSOM_PAYMENT_ERROR: "cyberGame.stage6.ransomPaymentError",
    LATERAL_MOVEMENT_ERROR: "cyberGame.stage6.lateralMovementError",
    WRONG_COMMAND_ERROR: "cyberGame.stage6.wrongCommandError",
    INCOMPLETE_CERT_REPORT: "cyberGame.stage6.incompleteCertReport",
    TIMEOUT_BSOD: "cyberGame.stage6.timeoutBsod",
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
        if (lower.includes("ransom")) {
            return t("cyberGame.stage6.ransomPaymentError", FEEDBACK_FALLBACKS["cyberGame.stage6.ransomPaymentError"]);
        }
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
    if (lower.includes("category")) {
        return t("cyberGame.stage4.invalidCategory", FEEDBACK_FALLBACKS["cyberGame.stage4.invalidCategory"]);
    }
    if (lower.includes("director")) {
        return t("cyberGame.stage4.realDirectorHandle", FEEDBACK_FALLBACKS["cyberGame.stage4.realDirectorHandle"]);
    }
    if (lower.includes("handle")) {
        return t("cyberGame.stage4.invalidHandle", FEEDBACK_FALLBACKS["cyberGame.stage4.invalidHandle"]);
    }
    if (lower.includes("tags")) {
        return t("cyberGame.stage5.invalidTags", FEEDBACK_FALLBACKS["cyberGame.stage5.invalidTags"]);
    }
    if (lower.includes("whitelist")) {
        return t("cyberGame.stage5.whitelistedIp", FEEDBACK_FALLBACKS["cyberGame.stage5.whitelistedIp"]);
    }
    if (lower.includes("invalidip") || /\bip\b/.test(lower)) {
        return t("cyberGame.stage5.invalidIp", FEEDBACK_FALLBACKS["cyberGame.stage5.invalidIp"]);
    }
    if (lower.includes("scareware")) {
        return t("cyberGame.stage6.scarewareError", FEEDBACK_FALLBACKS["cyberGame.stage6.scarewareError"]);
    }
    if (lower.includes("ransom")) {
        return t("cyberGame.stage6.ransomPaymentError", FEEDBACK_FALLBACKS["cyberGame.stage6.ransomPaymentError"]);
    }
    if (lower.includes("lateral")) {
        return t("cyberGame.stage6.lateralMovementError", FEEDBACK_FALLBACKS["cyberGame.stage6.lateralMovementError"]);
    }
    if (lower.includes("cert")) {
        return t("cyberGame.stage6.incompleteCertReport", FEEDBACK_FALLBACKS["cyberGame.stage6.incompleteCertReport"]);
    }
    if (lower.includes("timeout") || lower.includes("bsod")) {
        return t("cyberGame.stage6.timeoutBsod", FEEDBACK_FALLBACKS["cyberGame.stage6.timeoutBsod"]);
    }
    if (lower.includes("command")) {
        return t("cyberGame.stage6.wrongCommandError", FEEDBACK_FALLBACKS["cyberGame.stage6.wrongCommandError"]);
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
