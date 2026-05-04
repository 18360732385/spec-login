import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import { fetchRegisterCaptcha, register as registerApi } from "@/api/auth";
import { ApiError } from "@/api/errors";
import { registerFormSchema, type RegisterFormValues } from "@/schemas/auth";
import { useCaptcha } from "@/hooks/useCaptcha";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordField } from "@/components/PasswordField";
import { CaptchaField } from "@/components/CaptchaField";
import { AuthPageHeader, FormError, FormHint } from "./_shared";

export function RegisterPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const captcha = useCaptcha("register", { loader: fetchRegisterCaptcha });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
    getValues,
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      email: "",
      password: "",
      confirmPassword: "",
      captchaAnswer: "",
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    if (!captcha.ticket) {
      toast.error("请先获取图形验证码");
      captcha.refresh();
      return;
    }
    try {
      await registerApi({
        email: values.email.trim(),
        password: values.password,
        confirmPassword: values.confirmPassword,
        captchaTicket: captcha.ticket,
        captchaAnswer: values.captchaAnswer,
      });
      toast.success("注册成功，请查收激活邮件完成账户激活");
      navigate(`/activation/resend?email=${encodeURIComponent(values.email.trim())}`, {
        replace: true,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        switch (err.code) {
          case 31001: // 验证码错误，刷新并提示
            captcha.refresh();
            setError("captchaAnswer", { message: err.message });
            break;
          case 31002: // 邮箱已被注册
            setError("email", { message: err.message });
            break;
          case 31011: // 密码策略
            setError("password", { message: err.message });
            break;
          case 31012: // 确认密码不一致
            setError("confirmPassword", { message: err.message });
            break;
          default:
            break;
        }
        toast.error(err.message);
        return;
      }
      toast.error((err as Error).message || "注册失败，请稍后再试");
    }
  };

  const currentEmail = getValues("email");

  return (
    <div className="space-y-10 animate-fade-in">
      <AuthPageHeader
        title="创建账号"
        description="使用邮箱注册 login-service。注册后会收到激活邮件。"
      />

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="email">邮箱</Label>
          <Input
            id="email"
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
          <Label htmlFor="password">密码</Label>
          <PasswordField
            id="password"
            autoComplete="new-password"
            placeholder="8-20 位，须包含字母和数字"
            invalid={Boolean(errors.password)}
            {...register("password")}
          />
          {errors.password ? (
            <FormError>{errors.password.message}</FormError>
          ) : (
            <FormHint>密码需 8-20 位，且包含字母和数字。</FormHint>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword">确认密码</Label>
          <PasswordField
            id="confirmPassword"
            autoComplete="new-password"
            placeholder="再次输入密码"
            invalid={Boolean(errors.confirmPassword)}
            {...register("confirmPassword")}
          />
          <FormError>{errors.confirmPassword?.message}</FormError>
        </div>

        <div className="space-y-2">
          <Label htmlFor="captcha-register">图形验证码</Label>
          <CaptchaField
            id="captcha-register"
            state={captcha}
            onRefresh={captcha.refresh}
            invalid={Boolean(errors.captchaAnswer)}
            {...register("captchaAnswer")}
          />
          <FormError>{errors.captchaAnswer?.message}</FormError>
        </div>

        <Button type="submit" full loading={isSubmitting} disabled={isSubmitting}>
          {isSubmitting ? "提交中…" : "注册"}
        </Button>

        <p className="text-center text-sm text-ink-muted">
          已有账号？
          <Link to="/login" className="ml-1 auth-link">
            去登录
          </Link>
        </p>
        {currentEmail ? (
          <p className="text-center text-xs text-ink-soft">
            激活邮件将发送到：<span className="text-ink">{currentEmail}</span>
          </p>
        ) : null}
      </form>
    </div>
  );
}
