import { z } from 'zod';

const passwordRule = z
  .string()
  .min(8, '密码需8-20位，且包含字母和数字')
  .max(20, '密码需8-20位，且包含字母和数字')
  .regex(/^(?=.*[A-Za-z])(?=.*\d).{8,20}$/, '密码需8-20位，且包含字母和数字');

export const registerSchema = z
  .object({
    email: z.string().email('请输入您的邮箱'),
    password: passwordRule,
    confirmPassword: z.string(),
    captchaTicket: z.string().min(1, '请输入右侧验证码'),
    captchaAnswer: z.string().min(1, '请输入右侧验证码'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: '请再次输入密码',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: z.string().email('请输入您的注册邮箱'),
  password: z.string().min(1, '请输入密码'),
  rememberMe: z.boolean().optional(),
  captchaTicket: z.string().optional(),
  captchaAnswer: z.string().optional(),
});

export const activationResendSchema = z.object({
  email: z.string().email('请输入您的邮箱'),
  captchaTicket: z.string().min(1, '请输入右侧验证码'),
  captchaAnswer: z.string().min(1, '请输入右侧验证码'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('请输入您的注册邮箱'),
  captchaTicket: z.string().min(1, '请输入右侧验证码'),
  captchaAnswer: z.string().min(1, '请输入右侧验证码'),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, '链接无效'),
    newPassword: passwordRule,
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: '请再次输入密码',
    path: ['confirmPassword'],
  });
