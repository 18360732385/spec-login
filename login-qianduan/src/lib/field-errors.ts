import type { FieldErrors } from '@/api/types';
import type { Path, UseFormSetError } from 'react-hook-form';

/** 将后端 `fieldErrors` 写入 react-hook-form */
export function applyFieldErrors<T extends Record<string, unknown>>(
  setError: UseFormSetError<T>,
  fieldErrors: FieldErrors,
): void {
  for (const [name, message] of Object.entries(fieldErrors)) {
    setError(name as Path<T>, { type: 'server', message });
  }
}
