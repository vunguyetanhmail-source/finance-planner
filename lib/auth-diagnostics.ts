import { APIError } from "better-auth/api";

type AuthOperation = "sign-in" | "sign-up" | "sign-out";

// Do not log the error object, request headers, form values or API error message.
// They may contain credentials, session cookies or database connection details.
export function logAuthFailure(operation: AuthOperation, error: unknown) {
  if (error instanceof APIError) {
    const code = error.body?.code;
    console.error("[auth.failure]", {
      operation,
      status: error.statusCode,
      code: typeof code === "string" && /^[A-Z][A-Z0-9_]{0,79}$/.test(code)
        ? code
        : "UNKNOWN_AUTH_ERROR",
    });
    return;
  }

  console.error("[auth.failure]", { operation, code: "UNEXPECTED_AUTH_ERROR" });
}
