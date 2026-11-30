import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  signIn: vi.fn(), signUp: vi.fn(), signOut: vi.fn(), headers: vi.fn(), redirect: vi.fn(),
}));
vi.mock("../../lib/auth", () => ({ auth: { api: {
  signInEmail: mocks.signIn, signUpEmail: mocks.signUp, signOut: mocks.signOut,
} } }));
vi.mock("next/headers", () => ({ headers: mocks.headers }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

import { signIn, signOut, signUp } from "./actions";

const state = { message: "" };
const credentials = () => {
  const form = new FormData();
  form.set("name", " Alison ");
  form.set("email", "ALISON@example.com");
  form.set("password", "test-password-123");
  form.set("userId", "forged-owner");
  form.set("callbackURL", "https://untrusted.example");
  return form;
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.headers.mockResolvedValue(new Headers({ origin: "http://localhost:3000" }));
  mocks.redirect.mockImplementation((url: string) => { throw new Error(`REDIRECT:${url}`); });
});

describe("email authentication actions", () => {
  it("signs in using validated credentials and forwards request headers", async () => {
    await expect(signIn(state, credentials())).rejects.toThrow("REDIRECT:/dashboard");
    expect(mocks.signIn).toHaveBeenCalledExactlyOnceWith({
      body: { email: "alison@example.com", password: "test-password-123" },
      headers: expect.any(Headers),
    });
    expect(mocks.redirect).toHaveBeenCalledWith("/dashboard");
  });

  it("registers a trimmed name without accepting userId or a client redirect", async () => {
    await expect(signUp(state, credentials())).rejects.toThrow("REDIRECT:/dashboard");
    expect(mocks.signUp).toHaveBeenCalledWith({
      body: { name: "Alison", email: "alison@example.com", password: "test-password-123" },
      headers: expect.any(Headers),
    });
  });

  it.each(["email", "password"])("rejects a missing %s before calling the auth service", async field => {
    const form = credentials();
    form.delete(field);
    const result = await signIn(state, form);
    expect(result.fieldErrors?.[field as "email" | "password"]?.length).toBeGreaterThan(0);
    expect(mocks.signIn).not.toHaveBeenCalled();
    expect(JSON.stringify(result)).not.toContain("test-password");
  });

  it("rejects an empty name during registration", async () => {
    const form = credentials();
    form.set("name", "   ");
    expect((await signUp(state, form)).fieldErrors?.name?.length).toBeGreaterThan(0);
    expect(mocks.signUp).not.toHaveBeenCalled();
  });

  it.each([7, 129])("rejects passwords of length %i on the server", async length => {
    const form = credentials();
    form.set("password", "a".repeat(length));
    expect((await signUp(state, form)).fieldErrors?.password?.length).toBeGreaterThan(0);
    expect(mocks.signUp).not.toHaveBeenCalled();
  });

  it.each([signIn, signUp])("hides service errors and never returns credentials", async action => {
    mocks.signIn.mockRejectedValue(new Error("PRIVATE_DATABASE_URL"));
    mocks.signUp.mockRejectedValue(new Error("PRIVATE_DATABASE_URL"));
    const result = await action(state, credentials());
    expect(result.message).toBeTruthy();
    expect(JSON.stringify(result)).not.toContain("PRIVATE_DATABASE_URL");
    expect(JSON.stringify(result)).not.toContain("test-password");
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("signs out through Better Auth before redirecting to login", async () => {
    await expect(signOut()).rejects.toThrow("REDIRECT:/login");
    expect(mocks.signOut).toHaveBeenCalledWith({ headers: expect.any(Headers) });
  });

  it("does not announce logout or redirect if the auth service fails", async () => {
    mocks.signOut.mockRejectedValue(new Error("PRIVATE_FAILURE"));
    const result = await signOut();
    expect(result.message).toBeTruthy();
    expect(result.message).not.toContain("PRIVATE_FAILURE");
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});
