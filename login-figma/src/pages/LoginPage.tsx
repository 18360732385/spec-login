import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import { login, fetchLoginCaptcha } from "@/api/auth";
import { ApiError, ErrorCode } from "@/api/errors";
import { loginFormSchema, type LoginFormValues } from "@/schemas/auth";
import { useAuthStore } from "@/stores/auth";
import { useCaptcha } from "@/hooks/useCaptcha";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { PasswordField } from "@/components/PasswordField";
import { CaptchaField } from "@/components/CaptchaField";
import { STORAGE_KEYS } from "@/lib/env";
import { AuthPageHeader, FormError } from "./_shared";

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const setTokens = useAuthStore((s) => s.setTokens);

  const [captchaRequired, setCaptchaRequired] = useState(false);

  const captcha = useCaptcha("login", {
    loader: fetchLoginCaptcha,
    autoLoad: false,
  });

  const rememberedEmail = typeof window !== "undefined"
    ? localStorage.getItem(STORAGE_KEYS.rememberEmail) ?? ""
    : "";

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    setError,
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: rememberedEmail,
      password: "",
      rememberMe: Boolean(rememberedEmail),
      captchaAnswer: "",
    },
  });

  // 服务端一旦要求验证码，就自动拉一张
  useEffect(() => {
    if (captchaRequired && !captcha.imageBase64 && !captcha.loading) {
      captcha.refresh();
    }
  }, [captchaRequired, captcha]);

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const tokens = await login({
        email: values.email.trim(),
        password: values.password,
        rememberMe: values.rememberMe,
        captchaTicket: captchaRequired ? captcha.ticket ?? undefined : undefined,
        captchaAnswer: captchaRequired ? values.captchaAnswer : undefined,
      });
      setTokens(tokens);

      if (values.rememberMe) {
        localStorage.setItem(STORAGE_KEYS.rememberEmail, values.email.trim());
      } else {
        localStorage.removeItem(STORAGE_KEYS.rememberEmail);
      }

      toast.success("登录成功，正在进入工作台");

      const redirect = searchParams.get("redirect");
      navigate(redirect ? decodeURIComponent(redirect) : "/home", { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        // 31001 表示服务端要求（或拒绝了）图形验证码：强制开启验证码区并刷新票据
        if (err.code === ErrorCode.CAPTCHA_INVALID) {
          setCaptchaRequired(true);
          captcha.refresh();
          setValue("captchaAnswer", "");
          setError("captchaAnswer", { message: err.message });
          toast.error(err.message);
          return;
        }
        // 账户未激活：给一个跳激活重发的快捷入口
        if (err.code === ErrorCode.ACCOUNT_NOT_ACTIVATED) {
          toast.error(err.message);
          navigate(`/activation/resend?email=${encodeURIComponent(values.email.trim())}`);
          return;
        }
        // 密码错误累计到服务端阈值前，错误会映射为 31001（CAPTCHA_INVALID），上面已处理；
        // 其他密码/锁定/禁用类错误，统一回显在密码字段下方
        setError("password", { message: err.message });
        toast.error(err.message);
        return;
      }
      toast.error((err as Error).message || "登录失败，请稍后再试");
    }
  };

  return (
    <div className="space-y-10 animate-fade-in">
      <AuthPageHeader
        title="欢迎登录"
        description="使用 login-service 账号访问认证中心。"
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
          <div className="flex items-center justify-between">
            <Label htmlFor="password">密码</Label>
            <Link to="/password/forgot" className="text-xs auth-link">
              忘记密码？
            </Link>
          </div>
          <PasswordField
            id="password"
            autoComplete="current-password"
            placeholder="请输入登录密码"
            invalid={Boolean(errors.password)}
            {...register("password")}
          />
          <FormError>{errors.password?.message}</FormError>
        </div>

        {captchaRequired ? (
          <div className="space-y-2">
            <Label htmlFor="captcha-login">图形验证码</Label>
            <CaptchaField
              id="captcha-login"
              state={captcha}
              onRefresh={captcha.refresh}
              invalid={Boolean(errors.captchaAnswer)}
              {...register("captchaAnswer")}
            />
            <FormError>{errors.captchaAnswer?.message}</FormError>
          </div>
        ) : null}

        <div className="flex items-center justify-between">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-muted">
            <Controller
              control={control}
              name="rememberMe"
              render={({ field }) => (
                <Checkbox
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                />
              )}
            />
            记住我 <span className="text-xs text-ink-soft">（延长登录有效期）</span>
          </label>
          <Link to="/register" className="text-sm auth-link">
            还没有账号？注册
          </Link>
        </div>

        <Button type="submit" full loading={isSubmitting} disabled={isSubmitting}>
          {isSubmitting ? "登录中…" : "登录"}
        </Button>
      </form>
    </div>
  );
}
