"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { auth } from "../../lib/auth";
import { logAuthFailure } from "../../lib/auth-diagnostics";
import { signInSchema, signUpSchema, type AuthFormState } from "../../lib/auth-validation";

function readCredentials(form: FormData) {
  const text = (key: string) => {
    const value = form.get(key);
    return typeof value === "string" ? value : "";
  };
  return { name: text("name"), email: text("email"), password: text("password") };
}

export async function signIn(_previous: AuthFormState, form: FormData): Promise<AuthFormState> {
  const result = signInSchema.safeParse(readCredentials(form));
  if (!result.success) {
    return { message: "Hãy kiểm tra các ô bên dưới.", fieldErrors: z.flattenError(result.error).fieldErrors };
  }
  try {
    await auth.api.signInEmail({ body: result.data, headers: await headers() });
  } catch (error) {
    logAuthFailure("sign-in", error);
    // Do not reveal whether an email exists or return internal service errors.
    return { message: "Không đăng nhập được. Hãy kiểm tra email, mật khẩu và thử lại." };
  }
  // Redirect exceptions must not be caught by the error handler above.
  redirect("/dashboard");
}

export async function signUp(_previous: AuthFormState, form: FormData): Promise<AuthFormState> {
  const result = signUpSchema.safeParse(readCredentials(form));
  if (!result.success) {
    return { message: "Hãy kiểm tra các ô bên dưới.", fieldErrors: z.flattenError(result.error).fieldErrors };
  }
  try {
    await auth.api.signUpEmail({ body: result.data, headers: await headers() });
  } catch (error) {
    logAuthFailure("sign-up", error);
    return { message: "Không tạo được tài khoản. Hãy thử lại hoặc đăng nhập nếu cậu đã đăng ký." };
  }
  redirect("/dashboard");
}

export async function signOut(): Promise<AuthFormState> {
  try {
    await auth.api.signOut({ headers: await headers() });
  } catch (error) {
    logAuthFailure("sign-out", error);
    return { message: "Chưa đăng xuất được. Hãy thử lại." };
  }
  redirect("/login");
}
