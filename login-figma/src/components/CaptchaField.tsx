import { Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input, type InputProps } from "@/components/ui/input";

export interface CaptchaState {
  ticket: string | null;
  imageBase64: string | null;
  loading: boolean;
  error: string | null;
}

interface CaptchaFieldProps extends Omit<InputProps, "leftAddon" | "rightAddon"> {
  state: CaptchaState;
  onRefresh: () => void;
  label?: string;
}

/**
 * 图形验证码字段
 * - `imageBase64` **不含** `data:` 前缀，由本组件拼装（对齐 api-docs/captcha-register.md）
 * - 点击图片或右侧刷新按钮即重新拉取 ticket，保持唯一票据
 */
export function CaptchaField({
  state,
  onRefresh,
  className,
  disabled,
  ...inputProps
}: CaptchaFieldProps) {
  return (
    <div className="flex items-stretch gap-2">
      <div className="flex-1">
        <Input
          placeholder="请输入图形验证码"
          autoComplete="off"
          inputMode="text"
          maxLength={8}
          disabled={disabled || state.loading}
          className={className}
          {...inputProps}
        />
      </div>
      <button
        type="button"
        aria-label="刷新验证码"
        onClick={onRefresh}
        disabled={state.loading}
        className={cn(
          "relative flex h-11 w-[120px] shrink-0 items-center justify-center overflow-hidden rounded-md border border-ink-line bg-white transition-colors hover:border-brand-600",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40",
          state.loading && "opacity-70",
        )}
      >
        {state.loading ? (
          <Loader2 className="h-4 w-4 animate-spin text-ink-soft" aria-hidden />
        ) : state.imageBase64 ? (
          <img
            src={`data:image/png;base64,${state.imageBase64}`}
            alt="图形验证码，点击刷新"
            className="h-full w-full object-cover"
            draggable={false}
          />
        ) : state.error ? (
          <span className="flex items-center gap-1 text-xs text-danger">
            <RefreshCw className="h-3.5 w-3.5" />
            加载失败
          </span>
        ) : (
          <span className="flex items-center gap-1 text-xs text-ink-soft">
            <ShieldCheck className="h-3.5 w-3.5" />
            点击获取
          </span>
        )}
      </button>
    </div>
  );
}
