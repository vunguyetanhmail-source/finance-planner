import { z } from "zod";

export const signInSchema = z.object({
  email: z.email({ error: "Hãy nhập email hợp lệ." }).trim().toLowerCase(),
  password: z.string().min(8, { error: "Mật khẩu cần ít nhất 8 ký tự." })
    .max(128, { error: "Mật khẩu tối đa 128 ký tự." }),
});

export const signUpSchema = signInSchema.extend({
  name: z.string().trim().min(1, { error: "Hãy nhập tên của cậu." })
    .max(100, { error: "Tên tối đa 100 ký tự." }),
});

export type AuthFormState = {
  message: string;
  fieldErrors?: Partial<Record<"name" | "email" | "password", string[]>>;
};
