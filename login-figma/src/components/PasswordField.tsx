import * as React from "react";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { Input, type InputProps } from "@/components/ui/input";

type PasswordFieldProps = Omit<InputProps, "type" | "leftAddon" | "rightAddon">;

export const PasswordField = React.forwardRef<HTMLInputElement, PasswordFieldProps>(
  ({ ...props }, ref) => {
    const [visible, setVisible] = React.useState(false);
    return (
      <Input
        ref={ref}
        type={visible ? "text" : "password"}
        leftAddon={<KeyRound className="h-4 w-4" />}
        rightAddon={
          <button
            type="button"
            aria-label={visible ? "隐藏密码" : "显示密码"}
            className="text-ink-soft transition-colors hover:text-ink"
            onClick={() => setVisible((v) => !v)}
            tabIndex={-1}
          >
            {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        }
        {...props}
      />
    );
  },
);
PasswordField.displayName = "PasswordField";
