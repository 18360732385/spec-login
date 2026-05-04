import { ArrowUpRight, ShieldCheck, Timer } from "lucide-react";
import { useAuthStore } from "@/stores/auth";

function formatTime(epochSeconds: number | null): string {
  if (!epochSeconds) return "—";
  return new Date(epochSeconds * 1000).toLocaleString("zh-CN", {
    hour12: false,
  });
}

function truncateToken(token: string | null, visible = 8): string {
  if (!token) return "—";
  if (token.length <= visible * 2) return token;
  return `${token.slice(0, visible)}…${token.slice(-visible)}`;
}

export function HomePage() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const accessExpiresAt = useAuthStore((s) => s.accessExpiresAt);
  const refreshExpiresAt = useAuthStore((s) => s.refreshExpiresAt);

  return (
    <div className="space-y-10 animate-fade-in">
      <section className="rounded-lg border border-ink-line bg-white p-8 shadow-card">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-brand-50 text-brand-600">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-medium text-ink">欢迎回到 login-service</h1>
            <p className="text-sm text-ink-muted">当前已登录；这是前端演示工作台占位。</p>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <article className="rounded-lg border border-ink-line bg-white p-6">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-medium text-ink">
            <Timer className="h-4 w-4 text-brand-600" />
            会话信息
          </h2>
          <dl className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-ink-muted">access token</dt>
              <dd className="font-mono text-xs text-ink">{truncateToken(accessToken)}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-ink-muted">refresh token</dt>
              <dd className="font-mono text-xs text-ink">{truncateToken(refreshToken)}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-ink-muted">access 过期</dt>
              <dd className="text-ink">{formatTime(accessExpiresAt)}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-ink-muted">refresh 过期</dt>
              <dd className="text-ink">{formatTime(refreshExpiresAt)}</dd>
            </div>
          </dl>
        </article>

        <article className="rounded-lg border border-ink-line bg-white p-6">
          <h2 className="mb-3 text-sm font-medium text-ink">可用能力</h2>
          <ul className="space-y-3 text-sm">
            {[
              { label: "注册 / 激活 / 登录 / refresh / logout", href: "/login" },
              { label: "忘记密码 / 重置密码", href: "/password/forgot" },
              { label: "图形验证码（注册 / 登录 / 忘记密码）", href: "/register" },
            ].map((item) => (
              <li key={item.label} className="flex items-center justify-between">
                <span className="text-ink-muted">{item.label}</span>
                <a
                  href={item.href}
                  className="inline-flex items-center gap-1 auth-link text-xs"
                >
                  查看
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
            ))}
          </ul>
        </article>
      </section>
    </div>
  );
}
