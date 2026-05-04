import { describe, expect, it } from 'vitest';
import { registerSchema, resetPasswordSchema } from './auth';

describe('registerSchema', () => {
  it('rejects short password', () => {
    const r = registerSchema.safeParse({
      email: 'a@b.co',
      password: 'abc12',
      confirmPassword: 'abc12',
      captchaTicket: 't',
      captchaAnswer: 'ABCD',
    });
    expect(r.success).toBe(false);
  });

  it('accepts valid payload', () => {
    const r = registerSchema.safeParse({
      email: 'a@b.co',
      password: 'abcd1234',
      confirmPassword: 'abcd1234',
      captchaTicket: 't',
      captchaAnswer: 'ABCD',
    });
    expect(r.success).toBe(true);
  });
});

describe('resetPasswordSchema', () => {
  it('requires matching confirm', () => {
    const r = resetPasswordSchema.safeParse({
      token: 'x',
      newPassword: 'abcd1234',
      confirmPassword: 'abcd1235',
    });
    expect(r.success).toBe(false);
  });
});
