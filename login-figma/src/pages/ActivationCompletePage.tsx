import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { completeActivation } from "@/api/auth";
import { ApiError } from "@/api/errors";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AuthPageHeader } from "./_shared";

type Status = "idle" | "loading" | "success" | "invalid" | "already" | "error";

export function ActivationCompletePage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState<string>("");
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    /* eslint-disable react-hooks/set-state-in-effect -- 挂载即校验链接是合理副作用 */
    if (!token) {
      setStatus("invalid");
      setMessage("激活链接缺少 token 参数。");
      return;
    }
    setStatus("loading");
    /* eslint-enable react-hooks/set-state-in-effect */
    completeActivation(token)
      .then(() => {
        setStatus("success");
        setMessage("账户激活成功，请登录。");
      })
      .catch((err: Error) => {
        if (err instanceof ApiError) {
          if (err.code === 31008) {
            setStatus("already");
          } else if (err.code === 31007) {
            setStatus("invalid");
          } else {
            setStatus("error");
          }
          setMessage(err.message);
          return;
        }
        setStatus("error");
        setMessage(err.message || "激活失败，请稍后再试。");
      });
  }, [token]);

  return (
    <div className="space-y-10 animate-fade-in">
      <AuthPageHeader
        title="账户激活"
        description="系统正在核对你的激活链接。"
      />

      <div className="space-y-4">
        {status === "loading" || status === "idle" ? (
          <Alert tone="info">
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              正在校验激活链接，请稍候…
            </span>
          </Alert>
        ) : null}

        {status === "success" ? (
          <Alert tone="success">{message}</Alert>
        ) : null}

        {status === "already" ? (
          <Alert tone="info">{message}</Alert>
        ) : null}

        {status === "invalid" || status === "error" ? (
          <Alert tone="error">{message}</Alert>
        ) : null}
      </div>

      <div className="flex flex-col gap-3">
        {status === "success" || status === "already" ? (
          <Button asChild full>
            <Link to="/login">去登录</Link>
          </Button>
        ) : null}

        {status === "invalid" || status === "error" ? (
          <Button asChild full variant="secondary">
            <Link to="/activation/resend">重新发送激活邮件</Link>
          </Button>
        ) : null}

        <p className="text-center text-sm text-ink-muted">
          遇到问题？<Link to="/login" className="auth-link">返回登录</Link>
        </p>
      </div>
    </div>
  );
}
