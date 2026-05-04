import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { resetPassword } from "@/api/auth";
import { ApiError, ErrorCode } from "@/api/errors";
import {
  resetPasswordFormSchema,
  type ResetPasswordFormValues,
} from "@/schemas/auth";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { PasswordField } from "@/components/PasswordField";
import { AuthPageHeader, FormError, FormHint } from "./_shared";

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const token = searchParams.get("token");

  const [tokenDead, setTokenDead] = useState<boolean>(!token);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  const onSubmit = async (values: ResetPasswordFormValues) => {
    if (!token) {
      setTokenDead(true);
      return;
    }
    try {
      await resetPassword({
        token,
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      });
      toast.success("密码重置成功，请使用新密码登录");
      navigate("/login", { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        switch (err.code) {
          case ErrorCode.PASSWORD_POLICY:
            setError("newPassword", { message: err.message });
            break;
          case ErrorCode.PASSWORD_CONFIRM_MISMATCH:
            setError("confirmPassword", { message: err.message });
            break;
          case ErrorCode.RESET_LINK_INVALID:
            setTokenDead(true);
            break;
          default:
            break;
        }
        toast.error(err.message);
        return;
      }
      toast.error((err as Error).message || "重置失败，请稍后再试");
    }
  };

  if (tokenDead) {
    return (
      <div className="space-y-10 animate-fade-in">
        <AuthPageHeader
          title="重置密码"
          description="你的重置链接无效或已过期。"
        />
        <Alert tone="error">重置链接无效或已过期，请重新申请重置邮件。</Alert>
        <Button asChild full>
          <Link to="/password/forgot">重新申请重置邮件</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-10 animate-fade-in">
      <AuthPageHeader
        title="重置密码"
        description="设置新的登录密码，设置后旧 refresh token 将全部失效。"
      />

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="new-password">新密码</Label>
          <PasswordField
            id="new-password"
            autoComplete="new-password"
            placeholder="8-20 位，须包含字母和数字"
            invalid={Boolean(errors.newPassword)}
            {...register("newPassword")}
          />
          {errors.newPassword ? (
            <FormError>{errors.newPassword.message}</FormError>
          ) : (
            <FormHint>设置后所有登录会话将被吊销。</FormHint>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirm-password">确认新密码</Label>
          <PasswordField
            id="confirm-password"
            autoComplete="new-password"
            placeholder="再次输入新密码"
            invalid={Boolean(errors.confirmPassword)}
            {...register("confirmPassword")}
          />
          <FormError>{errors.confirmPassword?.message}</FormError>
        </div>

        <Button type="submit" full loading={isSubmitting} disabled={isSubmitting}>
          {isSubmitting ? "提交中…" : "重置密码"}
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
