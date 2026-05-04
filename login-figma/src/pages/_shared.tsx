import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/BrandLogo";

interface AuthPageHeaderProps {
  title: string;
  description?: ReactNode;
  withLogo?: boolean;
}

export function AuthPageHeader({ title, description, withLogo = true }: AuthPageHeaderProps) {
  return (
    <header className="flex flex-col gap-5">
      {withLogo ? (
        <div className="flex items-center gap-3">
          <BrandLogo size={48} />
          <Link to="/login" className="text-sm text-ink-soft hover:text-ink">
            login-service
          </Link>
        </div>
      ) : null}
      <div className="space-y-2">
        <h1 className="text-[36px] font-medium leading-[44px] text-ink">{title}</h1>
        {description ? (
          <p className="text-sm text-ink-muted">{description}</p>
        ) : null}
      </div>
    </header>
  );
}

export function FormError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return <p className="text-xs text-danger">{children}</p>;
}

export function FormHint({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return <p className="text-xs text-ink-soft">{children}</p>;
}
