import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
  leftAddon?: React.ReactNode;
  rightAddon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, invalid, leftAddon, rightAddon, type, ...props }, ref) => {
    if (leftAddon || rightAddon) {
      return (
        <div
          className={cn(
            "flex h-11 w-full items-center gap-2 rounded-md border bg-white px-3 text-sm transition-colors",
            "border-ink-line focus-within:border-brand-600 focus-within:ring-2 focus-within:ring-brand-600/20",
            invalid && "border-danger focus-within:border-danger focus-within:ring-danger/20",
            className,
          )}
        >
          {leftAddon ? <span className="text-ink-soft">{leftAddon}</span> : null}
          <input
            ref={ref}
            type={type ?? "text"}
            className="h-full w-full bg-transparent text-ink placeholder:text-ink-soft outline-none"
            {...props}
          />
          {rightAddon ? <span className="text-ink-soft">{rightAddon}</span> : null}
        </div>
      );
    }
    return (
      <input
        ref={ref}
        type={type ?? "text"}
        className={cn(
          "flex h-11 w-full rounded-md border border-ink-line bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-soft transition-colors",
          "focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20",
          "disabled:cursor-not-allowed disabled:opacity-50",
          invalid && "border-danger focus:border-danger focus:ring-danger/20",
          className,
        )}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";
