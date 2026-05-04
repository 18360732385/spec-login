import { describe, expect, it } from 'vitest';
import { applyFieldErrors } from './field-errors';

describe('applyFieldErrors', () => {
  it('calls setError for each field', () => {
    const calls: string[] = [];
    const setError = (name: string, opt: { message: string }) => {
      calls.push(`${name}:${opt.message}`);
    };
    applyFieldErrors(setError as never, { email: '无效', password: '太短' });
    expect(calls).toContain('email:无效');
    expect(calls).toContain('password:太短');
  });
});
