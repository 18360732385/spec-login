import { useCallback, useEffect, useState } from "react";
import type { CaptchaData } from "@/api/types";
import type { CaptchaState } from "@/components/CaptchaField";

type CaptchaKind = "register" | "login" | "forgot";

type CaptchaLoader = () => Promise<CaptchaData>;

interface UseCaptchaOptions {
  loader: CaptchaLoader;
  /** 是否在挂载时自动拉取；登录页默认 false（失败 3 次后再启用） */
  autoLoad?: boolean;
}

export interface UseCaptchaReturn extends CaptchaState {
  refresh: () => void;
  reset: () => void;
  /** 当前可提交的 ticket（若无 ticket 提示报错） */
  ticketOrThrow: () => string;
  kind: CaptchaKind;
}

export function useCaptcha(kind: CaptchaKind, options: UseCaptchaOptions): UseCaptchaReturn {
  const { loader, autoLoad = true } = options;
  const [ticket, setTicket] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    loader()
      .then((data) => {
        if (cancelled) return;
        setTicket(data.ticket);
        setImageBase64(data.imageBase64);
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setError(err.message || "验证码加载失败");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [loader]);

  const reset = useCallback(() => {
    setTicket(null);
    setImageBase64(null);
    setError(null);
  }, []);

  const ticketOrThrow = useCallback(() => {
    if (!ticket) throw new Error("请先获取图形验证码");
    return ticket;
  }, [ticket]);

  useEffect(() => {
    if (!autoLoad) return;
    // 仅在挂载时触发一次；内部 setState 由 refresh 的回调链承担
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { kind, ticket, imageBase64, loading, error, refresh, reset, ticketOrThrow };
}
