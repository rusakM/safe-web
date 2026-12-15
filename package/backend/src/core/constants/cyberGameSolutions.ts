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
