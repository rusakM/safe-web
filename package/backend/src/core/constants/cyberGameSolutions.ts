import { TStage6Command } from '../../shared/cyber-game.contract';

export const STAGE_1_PASSPHRASE_NORMALIZED = 'safe guard cyber vault';

/**
 * Normalizes a passphrase by lowercasing, replacing '-' and '_' with spaces, collapsing whitespace, and trimming.
 */
export function normalizePassphrase(input: string): string {
    return input
        .toLowerCase()
        .replace(/[-_]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

export const STAGE_2_FAKE_DOMAIN = 'eco-packag1ng.com';
export const STAGE_2_LEGIT_DOMAIN = 'eco-packaging.com';

/**
 * Normalizes a domain or email/URL input while preserving homoglyph characters such as '1'.
 */
export function normalizeDomain(input: string): string {
    let normalized = input.trim().toLowerCase();
    normalized = normalized.replace(/^(mailto:|https?:\/\/)/, '');

    const atIndex = normalized.lastIndexOf('@');
    if (atIndex !== -1) {
        normalized = normalized.slice(atIndex + 1);
    }

    const slashIndex = normalized.indexOf('/');
    if (slashIndex !== -1) {
        normalized = normalized.slice(0, slashIndex);
    }

    return normalized.trim();
}

export const STAGE_3_ORIGINAL_YEAR = 2015;
export const STAGE_3_REQUIRED_CRAP = ['authority', 'currency'] as const;
export const STAGE_3_CORRECT_STATEMENT_ID = 'factual_correction_2015';

export const STAGE_4_CATEGORY = 'exclusion';
export const STAGE_4_FAKE_HANDLE = '@art_dirrector';
export const STAGE_4_REAL_HANDLE = '@art_director';

/**
 * Normalizes a social media handle by trimming, lowercasing, and ensuring a leading '@' prefix.
 */
export function normalizeHandle(input: string): string {
    const normalized = input.trim().toLowerCase();
    if (!normalized) return '';
    return normalized.startsWith('@') ? normalized : `@${normalized}`;
}

export const STAGE_5_REQUIRED_TAGS = ['open_wifi', 'mitm', 'credential_stuffing'] as const;
export const STAGE_5_MALICIOUS_IP = '198.51.100.73';
export const STAGE_5_WHITELIST_PREFIX = '192.0.2.';

/**
 * Normalizes an attack classification tag by trimming, lowercasing, converting spaces/hyphens to '_', and unifying 'open_wi_fi'.
 */
export function normalizeAttackTag(tag: string): string {
    const normalized = tag
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, '_');

    return normalized === 'open_wi_fi' ? 'open_wifi' : normalized;
}

export const STAGE_6_COMMAND_SEQUENCE: readonly TStage6Command[] = [
    'DISCONNECT_NETWORK',
    'FORCE_QUIT',
    'RESTORE_BACKUPS',
    'SEND_CERT_REPORT',
];

export const STAGE_6_ALL_COMMANDS: readonly TStage6Command[] = [
    'DISCONNECT_NETWORK',
    'FORCE_QUIT',
    'RESTORE_BACKUPS',
    'SEND_CERT_REPORT',
    'SCAN_AND_FIX',
    'PAY_RANSOM',
    'RESTART_PC',
    'CLOSE_POPUP',
    'DISABLE_FIREWALL',
    'CLEAR_LOGS',
    'FORMAT_DRIVE',
    'SEND_EMAIL_ALL',
    'ENABLE_WIFI',
    'UPDATE_OS',
    'LOCK_SCREEN',
    'IGNORE_WARNING',
];

