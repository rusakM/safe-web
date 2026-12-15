import * as crypto from 'node:crypto';
import QRCode from 'qrcode';

import { ICyberGameMfaSetup } from '../shared/cyber-game.contract';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const DEFAULT_TOTP_STEP_SECONDS = 30;
const DEFAULT_TOTP_DIGITS = 6;

/**
 * Generates a cryptographically random RFC 4648 Base32 secret without '=' padding.
 */
export function generateBase32Secret(byteLength = 20): string {
    const bytes = crypto.randomBytes(byteLength);
    let bits = 0;
    let value = 0;
    let output = '';

    for (const byte of bytes) {
        value = (value << 8) | byte;
        bits += 8;
        while (bits >= 5) {
            output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
            bits -= 5;
        }
    }

    if (bits > 0) {
        output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
    }

    return output;
}

/**
 * Decodes an RFC 4648 Base32 encoded secret string into a Buffer.
 */
export function decodeBase32(secret: string): Buffer {
    const cleaned = secret.toUpperCase().replace(/[\s=]+/g, '');
    let bits = 0;
    let value = 0;
    const bytes: number[] = [];

    for (const char of cleaned) {
        const index = BASE32_ALPHABET.indexOf(char);
        if (index === -1) {
            throw new Error(`Invalid Base32 character: ${char}`);
        }
        value = (value << 5) | index;
        bits += 5;
        if (bits >= 8) {
            bytes.push((value >>> (bits - 8)) & 0xff);
            bits -= 8;
        }
    }

    return Buffer.from(bytes);
}

/**
 * Generates an RFC 6238 HMAC-SHA1 TOTP token for the given Base32 secret and timestamp.
 */
export function generateTotpToken(
    secret: string,
    timestampMs = Date.now(),
    stepSeconds = DEFAULT_TOTP_STEP_SECONDS,
    digits = DEFAULT_TOTP_DIGITS
): string {
    const key = decodeBase32(secret);
    const counter = Math.floor(Math.floor(timestampMs / 1000) / stepSeconds);

    const counterBuffer = Buffer.alloc(8);
    counterBuffer.writeBigUInt64BE(BigInt(counter), 0);

    const hmac = crypto.createHmac('sha1', key).update(counterBuffer).digest();
    const offset = hmac[hmac.length - 1] & 0x0f;
    const binaryCode =
        ((hmac[offset] & 0x7f) << 24) |
        ((hmac[offset + 1] & 0xff) << 16) |
        ((hmac[offset + 2] & 0xff) << 8) |
        (hmac[offset + 3] & 0xff);

    const otp = (binaryCode >>> 0) % 10 ** digits;
    return otp.toString().padStart(digits, '0');
}

/**
 * Verifies a 6-digit TOTP token against windows [-window..+window] using constant-time comparison.
 */
export function verifyTotpToken(secret: string, token: string, window = 1, timestampMs = Date.now()): boolean {
    if (!secret || typeof token !== 'string') {
        return false;
    }

    const normalizedToken = token.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(normalizedToken)) {
        return false;
    }

    let keyValid = true;
    try {
        if (decodeBase32(secret).length === 0) {
            keyValid = false;
        }
    } catch {
        keyValid = false;
    }
    if (!keyValid) {
        return false;
    }

    const tokenBuffer = Buffer.from(normalizedToken, 'utf8');
    let matched = false;

    for (let offset = -window; offset <= window; offset += 1) {
        const candidate = generateTotpToken(
            secret,
            timestampMs + offset * DEFAULT_TOTP_STEP_SECONDS * 1000,
            DEFAULT_TOTP_STEP_SECONDS,
            DEFAULT_TOTP_DIGITS
        );
        const candidateBuffer = Buffer.from(candidate, 'utf8');
        if (candidateBuffer.length === tokenBuffer.length && crypto.timingSafeEqual(candidateBuffer, tokenBuffer)) {
            matched = true;
        }
    }

    return matched;
}

/**
 * Builds an otpauth:// URI compatible with standard authenticator apps.
 */
export function buildOtpAuthUrl(
    secret: string,
    accountName = 'employee@trendstore.example',
    issuer = 'TrendStore'
): string {
    const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(accountName)}`;
    const params = new URLSearchParams({
        secret,
        issuer,
        algorithm: 'SHA1',
        digits: String(DEFAULT_TOTP_DIGITS),
        period: String(DEFAULT_TOTP_STEP_SECONDS),
    });
    return `otpauth://totp/${label}?${params.toString()}`;
}

/**
 * Generates MFA setup payload including QR code PNG data URL and manual Base32 secret.
 */
export async function generateMfaSetup(secret: string): Promise<ICyberGameMfaSetup> {
    const otpauthUrl = buildOtpAuthUrl(secret);
    const qrDataUrl = await QRCode.toDataURL(otpauthUrl, { width: 220, margin: 2 });
    return {
        otpauthUrl,
        qrDataUrl,
        manualSecret: secret,
    };
}
