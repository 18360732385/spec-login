import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import { fetchForgotPasswordCaptcha, forgotPassword } from "@/api/auth";
import { ApiError, ErrorCode } from "@/api/errors";
import {
  forgotPasswordFormSchema,
  type ForgotPasswordFormValues,
} from "@/schemas/auth";
import { useCaptcha } from "@/hooks/useCaptcha";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { CaptchaField } from "@/components/CaptchaField";
import { AuthPageHeader, FormError } from "./_shared";

export function ForgotPasswordPage() {
  const toast = useToast();
  const captcha = useCaptcha("forgot", { loader: fetchForgotPasswordCaptcha });
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
    getValues,
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: { email: "", captchaAnswer: "" },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    if (!captcha.ticket) {
      toast.error("请先获取图形验证码");
      captcha.refresh();
      return;
    }
    try {
      await forgotPassword({
        email: values.email.trim(),
        captchaTicket: captcha.ticket,
        captchaAnswer: values.captchaAnswer,
      });
      // 后端对邮箱是否存在均返回同一文案，防枚举
      toast.success("重置邮件已发送，请查收");
      setSent(true);
      captcha.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === ErrorCode.CAPTCHA_INVALID) {
          setError("captchaAnswer", { message: err.message });
          captcha.refresh();
        }
        toast.error(err.message);
        return;
      }
      toast.error((err as Error).message || "请求失败，请稍后再试");
    }
  };

  return (
    <div className="space-y-10 animate-fade-in">
      <AuthPageHeader
        title="忘记密码"
        description="输入注册邮箱，我们会发送一封重置密码邮件。"
      />

      {sent ? (
        <Alert tone="info">
          若 <strong>{getValues("email")}</strong> 对应的账户存在且处于可登录状态，
          你会很快收到重置邮件。链接有效期 1 小时。
        </Alert>
      ) : null}

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="forgot-email">邮箱</Label>
          <Input
            id="forgot-email"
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
          <Label htmlFor="forgot-captcha">图形验证码</Label>
          <CaptchaField
            id="forgot-captcha"
            state={captcha}
            onRefresh={captcha.refresh}
            invalid={Boolean(errors.captchaAnswer)}
            {...register("captchaAnswer")}
          />
          <FormError>{errors.captchaAnswer?.message}</FormError>
        </div>

        <Button type="submit" full loading={isSubmitting} disabled={isSubmitting}>
          {isSubmitting ? "发送中…" : "发送重置邮件"}
        </Button>

        <p className="text-center text-sm text-ink-muted">
          想起来了？
          <Link to="/login" className="ml-1 auth-link">
            返回登录
          </Link>
        </p>
      </form>
    </div>
  );
}
