import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import { fetchRegisterCaptcha, resendActivation } from "@/api/auth";
import { ApiError, ErrorCode } from "@/api/errors";
import {
  activationResendFormSchema,
  type ActivationResendFormValues,
} from "@/schemas/auth";
import { useCaptcha } from "@/hooks/useCaptcha";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { CaptchaField } from "@/components/CaptchaField";
import { AuthPageHeader, FormError } from "./_shared";

const COOLDOWN_SECONDS = 60;

export function ActivationResendPage() {
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const prefilledEmail = searchParams.get("email") ?? "";

  const captcha = useCaptcha("register", { loader: fetchRegisterCaptcha });
  const [cooldown, setCooldown] = useState(0);
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<ActivationResendFormValues>({
    resolver: zodResolver(activationResendFormSchema),
    defaultValues: {
      email: prefilledEmail,
      captchaAnswer: "",
    },
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const onSubmit = async (values: ActivationResendFormValues) => {
    if (!captcha.ticket) {
      toast.error("请先获取图形验证码");
      captcha.refresh();
      return;
    }
    try {
      await resendActivation({
        email: values.email.trim(),
        captchaTicket: captcha.ticket,
        captchaAnswer: values.captchaAnswer,
      });
      toast.success("激活邮件已发送，请查收");
      setSent(true);
      setCooldown(COOLDOWN_SECONDS);
      captcha.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === ErrorCode.CAPTCHA_INVALID) {
          setError("captchaAnswer", { message: err.message });
          captcha.refresh();
        } else if (err.code === ErrorCode.MAIL_RATE_LIMITED) {
          setCooldown(COOLDOWN_SECONDS);
        }
        toast.error(err.message);
        return;
      }
      toast.error((err as Error).message || "发送失败，请稍后再试");
    }
  };

  return (
    <div className="space-y-10 animate-fade-in">
      <AuthPageHeader
        title="重发激活邮件"
        description="没收到激活邮件？确认邮箱后再发一次。60 秒内请勿重复提交。"
      />

      {sent ? (
        <Alert tone="success">
          我们已把激活邮件重新发往 <strong>{prefilledEmail || "你的邮箱"}</strong>，
          请在收件箱或垃圾邮件里查找。链接有效期 24 小时。
        </Alert>
      ) : null}

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="resend-email">邮箱</Label>
          <Input
            id="resend-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            leftAddon={<Mail className="h-4 w-4" />}
            invalid={Boolean(errors.email)}
            {...register("email")}
          />
          <FormError>{errors.email?.message}</FormError>
        </div>

        <div className="space-y-2">
          <Label htmlFor="resend-captcha">图形验证码</Label>
          <CaptchaField
            id="resend-captcha"
            state={captcha}
            onRefresh={captcha.refresh}
            invalid={Boolean(errors.captchaAnswer)}
            {...register("captchaAnswer")}
          />
          <FormError>{errors.captchaAnswer?.message}</FormError>
        </div>

        <Button
          type="submit"
          full
          loading={isSubmitting}
          disabled={isSubmitting || cooldown > 0}
        >
          {cooldown > 0 ? `${cooldown}s 后可再次发送` : isSubmitting ? "发送中…" : "发送激活邮件"}
        </Button>

        <p className="text-center text-sm text-ink-muted">
          <Link to="/login" className="auth-link">
            返回登录
          </Link>
        </p>
      </form>
    </div>
  );
}
