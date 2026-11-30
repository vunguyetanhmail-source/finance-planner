"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { authClient } from "../../lib/auth-client";
import type { AuthFormState } from "../../lib/auth-validation";
import { signIn, signUp } from "./actions";

const initialState: AuthFormState = { message: "" };
const inputStyle = "mt-2 w-full rounded-lg border border-slate-400 bg-white px-3 py-2 text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700";

export default function AuthForm({ mode, githubEnabled }: {
  mode: "login" | "register";
  githubEnabled: boolean;
}) {
  const registering = mode === "register";
  const [state, action, pending] = useActionState(registering ? signUp : signIn, initialState);
  const [githubPending, setGithubPending] = useState(false);
  const [githubError, setGithubError] = useState("");

  async function githubSignIn() {
    setGithubPending(true);
    setGithubError("");
    try {
      const result = await authClient.signIn.social({ provider: "github", callbackURL: "/dashboard" });
      if (result.error) {
        setGithubError("Chưa đăng nhập được bằng GitHub. Hãy thử lại.");
        setGithubPending(false);
      }
    } catch {
      setGithubError("Không kết nối được với GitHub. Hãy thử lại.");
      setGithubPending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10 text-slate-900">
      <section aria-labelledby="auth-title" className="w-full max-w-md space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <header className="space-y-2">
          <Link href="/" className="rounded text-sm text-blue-700 underline focus-visible:outline-2">Finance Planner</Link>
          <h1 id="auth-title" className="text-2xl font-bold">{registering ? "Tạo tài khoản" : "Đăng nhập"}</h1>
          <p className="text-sm text-slate-600">Quản lý thu chi trong tài khoản của cậu.</p>
        </header>
        <form action={action} className="space-y-4" aria-busy={pending}>
          <fieldset disabled={pending || githubPending} className="space-y-4 disabled:opacity-60">
            <legend className="sr-only">{registering ? "Thông tin đăng ký" : "Thông tin đăng nhập"}</legend>
            {registering ? (
              <div>
                <label htmlFor="name" className="font-medium">Tên</label>
                <input id="name" name="name" autoComplete="name" required maxLength={100} className={inputStyle}
                  aria-invalid={Boolean(state.fieldErrors?.name)} aria-describedby={state.fieldErrors?.name ? "name-error" : undefined} />
                {state.fieldErrors?.name ? <p id="name-error" className="mt-1 text-sm text-red-700">{state.fieldErrors.name.join(" ")}</p> : null}
              </div>
            ) : null}
            <div>
              <label htmlFor="email" className="font-medium">Email</label>
              <input id="email" name="email" type="email" autoComplete="email" required className={inputStyle}
                aria-invalid={Boolean(state.fieldErrors?.email)} aria-describedby={state.fieldErrors?.email ? "email-error" : undefined} />
              {state.fieldErrors?.email ? <p id="email-error" className="mt-1 text-sm text-red-700">{state.fieldErrors.email.join(" ")}</p> : null}
            </div>
            <div>
              <label htmlFor="password" className="font-medium">Mật khẩu</label>
              <input id="password" name="password" type="password" autoComplete={registering ? "new-password" : "current-password"}
                required minLength={8} maxLength={128} className={inputStyle}
                aria-invalid={Boolean(state.fieldErrors?.password)} aria-describedby="password-hint password-error" />
              <p id="password-hint" className="mt-1 text-sm text-slate-600">Từ 8 đến 128 ký tự.</p>
              <p id="password-error" className="mt-1 text-sm text-red-700">{state.fieldErrors?.password?.join(" ")}</p>
            </div>
            <button type="submit" className="w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">
              {pending ? "Đang xử lý…" : registering ? "Đăng ký" : "Đăng nhập"}
            </button>
          </fieldset>
          {state.message ? <p role="alert" className="text-sm text-red-700">{state.message}</p> : null}
        </form>
        {githubEnabled ? (
          <div className="space-y-2 border-t border-slate-200 pt-5">
            <button type="button" onClick={githubSignIn} disabled={pending || githubPending}
              className="w-full rounded-lg border border-slate-400 px-4 py-3 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-60">
              {githubPending ? "Đang mở GitHub…" : "Tiếp tục với GitHub"}
            </button>
            {githubError ? <p role="alert" className="text-sm text-red-700">{githubError}</p> : null}
          </div>
        ) : null}
        <p className="text-sm text-slate-600">
          {registering ? "Đã có tài khoản? " : "Chưa có tài khoản? "}
          <Link href={registering ? "/login" : "/register"} className="rounded font-medium text-blue-700 underline focus-visible:outline-2">
            {registering ? "Đăng nhập" : "Đăng ký"}
          </Link>
        </p>
      </section>
    </main>
  );
}
