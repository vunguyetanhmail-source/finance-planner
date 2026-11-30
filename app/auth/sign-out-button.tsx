"use client";

import { useActionState } from "react";
import type { AuthFormState } from "../../lib/auth-validation";
import { signOut } from "./actions";

const initialState: AuthFormState = { message: "" };

export default function SignOutButton() {
  const [state, action, pending] = useActionState(signOut, initialState);
  return (
    <form action={action} className="space-y-1">
      <button disabled={pending} className="rounded text-sm font-medium text-blue-700 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60">
        {pending ? "Đang đăng xuất…" : "Đăng xuất"}
      </button>
      {state.message ? <p role="alert" className="text-sm text-red-700">{state.message}</p> : null}
    </form>
  );
}
