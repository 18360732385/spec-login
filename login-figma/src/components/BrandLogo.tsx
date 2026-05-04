import { cn } from "@/lib/utils";

interface BrandLogoProps {
  className?: string;
  size?: number;
}

/**
 * login-service 品牌占位 logo
 * 风格对齐 Figma：蓝色圆角方块 + 白色闪电符号
 */
export function BrandLogo({ className, size = 40 }: BrandLogoProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-center rounded-[10px] bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-card",
        className,
      )}
      style={{ width: size, height: size }}
      aria-label="login-service"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        width={size * 0.55}
        height={size * 0.55}
        aria-hidden
      >
        <path
          d="M13.5 3L5 13.5h5.5L10 21l8.5-10.5H13L13.5 3z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}
