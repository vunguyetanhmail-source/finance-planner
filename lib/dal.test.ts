import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  headers: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("./auth", () => ({ auth: { api: { getSession: mocks.getSession } } }));
vi.mock("next/headers", () => ({ headers: mocks.headers }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

import { getUser, requireUser } from "./dal";

describe("session access", () => {
  const user = { id: "user-a", name: "User A", email: "a@example.com" };
  let requestHeaders: Headers;

  beforeEach(() => {
    vi.resetAllMocks();
    requestHeaders = new Headers({ cookie: "session=opaque-token" });
    mocks.headers.mockResolvedValue(requestHeaders);
    mocks.getSession.mockResolvedValue(null);
    mocks.redirect.mockImplementation(() => {
      throw new Error("NEXT_REDIRECT");
    });
  });

  it("passes incoming request headers to Better Auth and returns the session user", async () => {
    mocks.getSession.mockResolvedValue({ user });
    await expect(getUser()).resolves.toEqual(user);
    expect(mocks.getSession).toHaveBeenCalledWith({ headers: requestHeaders });
  });

  it("returns null for an unauthenticated request so API routes can return 401", async () => {
    await expect(getUser()).resolves.toBeNull();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("redirects unauthenticated page/action requests to login", async () => {
    await expect(requireUser()).rejects.toThrow("NEXT_REDIRECT");
    expect(mocks.redirect).toHaveBeenCalledWith("/login");
  });

  it("returns the authenticated owner without a demo-user lookup", async () => {
    mocks.getSession.mockResolvedValue({ user });
    await expect(requireUser()).resolves.toEqual(user);
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("propagates an auth service failure without falling back to demo access", async () => {
    mocks.getSession.mockRejectedValue(new Error("Auth unavailable"));
    await expect(requireUser()).rejects.toThrow("Auth unavailable");
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});
