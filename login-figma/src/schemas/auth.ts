import { z } from "zod";

/** 邮箱：使用 zod 内置校验（与后端 @Email 对齐） */
export const emailSchema = z
  .string({ message: "请输入邮箱" })
  .min(1, "请输入邮箱")
  .email("请输入有效的邮箱地址");

/**
 * 密码策略（对齐后端 ErrorCode.PASSWORD_POLICY = 31011）
 * 8-20 位，必须包含字母与数字
 */
export const passwordSchema = z
  .string({ message: "请输入密码" })
  .min(8, "密码需 8-20 位，且包含字母和数字")
  .max(20, "密码需 8-20 位，且包含字母和数字")
  .refine((v) => /[A-Za-z]/.test(v) && /[0-9]/.test(v), {
    message: "密码需 8-20 位，且包含字母和数字",
  });

export const captchaAnswerSchema = z
  .string({ message: "请输入验证码" })
  .min(1, "请输入验证码")
  .max(8, "验证码长度异常");

export const loginFormSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "请输入密码"),
  rememberMe: z.boolean(),
  captchaAnswer: z.string(),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;

export const registerFormSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, "请再次输入密码"),
    captchaAnswer: captchaAnswerSchema,
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "两次输入的密码不一致",
    path: ["confirmPassword"],
  });

export type RegisterFormValues = z.infer<typeof registerFormSchema>;

export const activationResendFormSchema = z.object({
  email: emailSchema,
  captchaAnswer: captchaAnswerSchema,
});

export type ActivationResendFormValues = z.infer<typeof activationResendFormSchema>;

export const forgotPasswordFormSchema = z.object({
  email: emailSchema,
  captchaAnswer: captchaAnswerSchema,
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordFormSchema>;

export const resetPasswordFormSchema = z
  .object({
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, "请再次输入新密码"),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "两次输入的密码不一致",
    path: ["confirmPassword"],
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>;
