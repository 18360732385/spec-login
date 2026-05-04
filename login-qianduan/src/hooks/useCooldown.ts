import { useCallback, useState } from 'react';

/** 触发后 `active` 为 true，持续 `durationMs` 后自动恢复 false */
export function useCooldown(durationMs: number) {
  const [active, setActive] = useState(false);

  const trigger = useCallback(() => {
    setActive(true);
    window.setTimeout(() => setActive(false), durationMs);
  }, [durationMs]);

  return [active, trigger] as const;
}
