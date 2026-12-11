import { describe, expect, it } from 'vitest';
import {
  deriveBaseUsernameFromGoogle,
  generateInviteCode,
  hashPassword,
  normalizeUsername,
  signSessionToken,
  validateUsername,
  verifyPassword,
  verifySessionToken,
} from '../../server/auth';

describe('server/auth crypto & validation helpers', () => {
  it('hashes and verifies passwords with scrypt salts', () => {
    const hashA = hashPassword('super-secret-123');
    const hashB = hashPassword('super-secret-123');
    expect(hashA).not.toBe(hashB);
    expect(verifyPassword('super-secret-123', hashA)).toBe(true);
    expect(verifyPassword('wrong-password', hashA)).toBe(false);
    expect(verifyPassword('super-secret-123', 'malformed')).toBe(false);
  });

  it('signs, verifies, and rejects tampered or expired session tokens', () => {
    const secret = 'test-session-secret-0123456789';
    const token = signSessionToken('user-42', secret, 3600);
    expect(verifySessionToken(token, secret)).toEqual({ uid: 'user-42' });

    // Tampered token
    const tampered = `${token.slice(0, -2)}aa`;
    expect(verifySessionToken(tampered, secret)).toBeNull();

    // Wrong secret
    expect(verifySessionToken(token, 'different-secret-value')).toBeNull();

    // Expired token
    const expired = signSessionToken('user-42', secret, -10);
    expect(verifySessionToken(expired, secret)).toBeNull();
  });

  it('normalizes and validates usernames cleanly', () => {
    expect(normalizeUsername('  @Alex_99 ')).toBe('alex_99');
    expect(validateUsername('alex_99')).toBeNull();
    expect(validateUsername('ab')).not.toBeNull();
    expect(validateUsername('bad-name!')).not.toBeNull();
  });

  it('generates URL-safe invite codes and Google fallback handles', () => {
    const c1 = generateInviteCode();
    const c2 = generateInviteCode();
    expect(c1).toHaveLength(10);
    expect(c1).not.toBe(c2);
    expect(/^[A-Za-z0-9_-]+$/.test(c1)).toBe(true);

    expect(deriveBaseUsernameFromGoogle('Adrian G.', 'adrian@example.com')).toBe('adriang');
    expect(deriveBaseUsernameFromGoogle('!', 'a@b.com')).toBe('player_lab');
  });
});
