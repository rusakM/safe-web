import { describe, expect, it } from 'vitest';

import {
    buildOtpAuthUrl,
    decodeBase32,
    generateBase32Secret,
    generateMfaSetup,
    generateTotpToken,
    verifyTotpToken,
} from '../../src/helpers/totp';

describe('helpers/totp.ts', () => {
    // RFC 6238 Appendix B test vector key: "12345678901234567890" (20 bytes ASCII)
    const RFC_SECRET_BASE32 = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';

    describe('generateBase32Secret & decodeBase32', () => {
        it('should generate an unpadded RFC 4648 Base32 secret of expected length', () => {
            const secret = generateBase32Secret(20);
            expect(secret).toMatch(/^[A-Z2-7]{32}$/);
            expect(secret).not.toContain('=');
            expect(decodeBase32(secret)).toHaveLength(20);
        });

        it('should decode the RFC 6238 Base32 test vector to ASCII 12345678901234567890', () => {
            const decoded = decodeBase32(RFC_SECRET_BASE32);
            expect(decoded.toString('ascii')).toBe('12345678901234567890');
        });

        it('should throw on invalid Base32 characters', () => {
            expect(() => decodeBase32('INVALID1089')).toThrow();
        });
    });

    describe('generateTotpToken (RFC 6238 SHA-1 vectors)', () => {
        it('should match official RFC 6238 Appendix B SHA-1 8-digit vectors', () => {
            expect(generateTotpToken(RFC_SECRET_BASE32, 59 * 1000, 30, 8)).toBe('94287082');
            expect(generateTotpToken(RFC_SECRET_BASE32, 1111111109 * 1000, 30, 8)).toBe('07081804');
            expect(generateTotpToken(RFC_SECRET_BASE32, 1111111111 * 1000, 30, 8)).toBe('14050471');
            expect(generateTotpToken(RFC_SECRET_BASE32, 1234567890 * 1000, 30, 8)).toBe('89005924');
            expect(generateTotpToken(RFC_SECRET_BASE32, 2000000000 * 1000, 30, 8)).toBe('69279037');
        });

        it('should produce a zero-padded 6-digit token by default', () => {
            expect(generateTotpToken(RFC_SECRET_BASE32, 59 * 1000)).toBe('287082');
            expect(generateTotpToken(RFC_SECRET_BASE32, 1111111109 * 1000)).toBe('081804');
        });
    });

    describe('verifyTotpToken', () => {
        const baseTimestamp = 1_700_000_010_000;

        it('should accept exact current window token and token containing spaces', () => {
            const token = generateTotpToken(RFC_SECRET_BASE32, baseTimestamp);
            expect(verifyTotpToken(RFC_SECRET_BASE32, token, 1, baseTimestamp)).toBe(true);
            expect(verifyTotpToken(RFC_SECRET_BASE32, `${token.slice(0, 3)} ${token.slice(3)}`, 1, baseTimestamp)).toBe(
                true
            );
        });

        it('should accept tokens within +/- 30s (window = 1) and reject +/- 60s', () => {
            const prevStepToken = generateTotpToken(RFC_SECRET_BASE32, baseTimestamp - 30_000);
            const nextStepToken = generateTotpToken(RFC_SECRET_BASE32, baseTimestamp + 30_000);
            const expiredStepToken = generateTotpToken(RFC_SECRET_BASE32, baseTimestamp - 60_000);
            const futureStepToken = generateTotpToken(RFC_SECRET_BASE32, baseTimestamp + 60_000);

            expect(verifyTotpToken(RFC_SECRET_BASE32, prevStepToken, 1, baseTimestamp)).toBe(true);
            expect(verifyTotpToken(RFC_SECRET_BASE32, nextStepToken, 1, baseTimestamp)).toBe(true);
            expect(verifyTotpToken(RFC_SECRET_BASE32, expiredStepToken, 1, baseTimestamp)).toBe(false);
            expect(verifyTotpToken(RFC_SECRET_BASE32, futureStepToken, 1, baseTimestamp)).toBe(false);
        });

        it('should reject wrong or malformed tokens', () => {
            const valid = generateTotpToken(RFC_SECRET_BASE32, baseTimestamp);
            const wrong = valid === '000000' ? '000001' : '000000';

            expect(verifyTotpToken(RFC_SECRET_BASE32, wrong, 1, baseTimestamp)).toBe(false);
            expect(verifyTotpToken(RFC_SECRET_BASE32, '12345', 1, baseTimestamp)).toBe(false);
            expect(verifyTotpToken(RFC_SECRET_BASE32, '1234567', 1, baseTimestamp)).toBe(false);
            expect(verifyTotpToken(RFC_SECRET_BASE32, 'abcdef', 1, baseTimestamp)).toBe(false);
            expect(verifyTotpToken('', valid, 1, baseTimestamp)).toBe(false);
        });
    });

    describe('buildOtpAuthUrl & generateMfaSetup', () => {
        it('should build a standard otpauth:// URL with TrendStore issuer', () => {
            const url = buildOtpAuthUrl(RFC_SECRET_BASE32);
            expect(url).toContain('otpauth://totp/TrendStore:employee%40trendstore.example?');
            expect(url).toContain(`secret=${RFC_SECRET_BASE32}`);
            expect(url).toContain('issuer=TrendStore');
            expect(url).toContain('algorithm=SHA1');
            expect(url).toContain('digits=6');
            expect(url).toContain('period=30');
        });

        it('should generate a PNG data URL QR code and return manualSecret', async () => {
            const setup = await generateMfaSetup(RFC_SECRET_BASE32);
            expect(setup.manualSecret).toBe(RFC_SECRET_BASE32);
            expect(setup.otpauthUrl).toBe(buildOtpAuthUrl(RFC_SECRET_BASE32));
            expect(setup.qrDataUrl.startsWith('data:image/png;base64,')).toBe(true);
        });
    });
});
