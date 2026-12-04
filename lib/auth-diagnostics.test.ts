import { APIError } from "better-auth/api";
import { afterEach, describe, expect, it, vi } from "vitest";
import { logAuthFailure } from "./auth-diagnostics";

afterEach(() => vi.restoreAllMocks());

describe("authentication diagnostics", () => {
  it("records an actionable API error code without error details or credentials", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new APIError("UNPROCESSABLE_ENTITY", {
      code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
      message: "private@example.com PRIVATE_PASSWORD PRIVATE_DATABASE_URL",
    });

    logAuthFailure("sign-up", error);

    expect(log).toHaveBeenCalledExactlyOnceWith("[auth.failure]", {
      operation: "sign-up", status: 422, code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
    });
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/PRIVATE_|private@example/);
  });

  it("does not log unexpected errors or arbitrary thrown objects", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    logAuthFailure("sign-in", new Error("PRIVATE_DATABASE_URL"));
    logAuthFailure("sign-out", { password: "PRIVATE_PASSWORD", token: "PRIVATE_COOKIE" });

    expect(log).toHaveBeenNthCalledWith(1, "[auth.failure]", {
      operation: "sign-in", code: "UNEXPECTED_AUTH_ERROR",
    });
    expect(log).toHaveBeenNthCalledWith(2, "[auth.failure]", {
      operation: "sign-out", code: "UNEXPECTED_AUTH_ERROR",
    });
    expect(JSON.stringify(log.mock.calls)).not.toContain("PRIVATE_");
  });

  it("rejects malformed diagnostic codes instead of logging their contents", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    logAuthFailure("sign-up", new APIError("BAD_REQUEST", {
      code: "private@example.com\nPRIVATE_PASSWORD", message: "PRIVATE_MESSAGE",
    }));
    expect(log).toHaveBeenCalledExactlyOnceWith("[auth.failure]", {
      operation: "sign-up", status: 400, code: "UNKNOWN_AUTH_ERROR",
    });
    expect(JSON.stringify(log.mock.calls)).not.toContain("PRIVATE_");
  });
});
