import * as React from "react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const alertVariants = cva(
  "flex items-start gap-2 rounded-md border px-3 py-2.5 text-sm",
  {
    variants: {
      tone: {
        info: "border-brand-200 bg-brand-50 text-brand-700",
        success: "border-success/30 bg-success/10 text-success",
        error: "border-danger/30 bg-danger/5 text-danger",
      },
    },
    defaultVariants: { tone: "info" },
  },
);

const toneIcon = {
  info: Info,
  success: CheckCircle2,
  error: AlertCircle,
} as const;

export interface AlertProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {}

export function Alert({ className, tone = "info", children, ...props }: AlertProps) {
  const Icon = toneIcon[tone ?? "info"];
  return (
    <div role="alert" className={cn(alertVariants({ tone }), className)} {...props}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div className="flex-1 leading-5">{children}</div>
    </div>
  );
}
