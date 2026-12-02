import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ listAccounts: vi.fn(), headers: vi.fn() }));
vi.mock("../../lib/auth", () => ({ auth: { api: { listUserAccounts: mocks.listAccounts } } }));
vi.mock("next/headers", () => ({ headers: mocks.headers }));
vi.mock("./sign-out-button", () => ({ default: () => null }));
vi.mock("./link-github-button", () => ({ default: () => createElement("button", {}, "Liên kết GitHub") }));

vi.mock("../wishlist/milestone-notifications", () => ({ default: () => null }));

import UserMenu from "./user-menu";

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("GITHUB_CLIENT_ID", "test-client");
  vi.stubEnv("GITHUB_CLIENT_SECRET", "test-secret");
  mocks.headers.mockResolvedValue(new Headers({ cookie: "session=opaque-token" }));
  mocks.listAccounts.mockResolvedValue([{ providerId: "credential" }]);
});
afterEach(() => vi.unstubAllEnvs());

describe("GitHub linking entry point", () => {
  it("offers explicit linking for a signed-in password account", async () => {
    const html = renderToStaticMarkup(await UserMenu({ name: "Alison" }));
    expect(mocks.listAccounts).toHaveBeenCalledWith({ headers: expect.any(Headers) });
    expect(html).toContain("Liên kết GitHub");
    expect(html).not.toContain("test-secret");
  });

  it("shows the linked status after GitHub is attached to the session user", async () => {
    mocks.listAccounts.mockResolvedValue([{ providerId: "credential" }, { providerId: "github" }]);
    const html = renderToStaticMarkup(await UserMenu({ name: "Alison" }));
    expect(html).toContain("GitHub đã liên kết");
    expect(html).not.toContain("<button");
  });

  it("does not offer GitHub or read account associations while the provider is disabled", async () => {
    vi.stubEnv("GITHUB_CLIENT_ID", "");
    vi.stubEnv("GITHUB_CLIENT_SECRET", "");
    const html = renderToStaticMarkup(await UserMenu({ name: "Alison" }));
    expect(html).not.toContain("GitHub");
    expect(mocks.listAccounts).not.toHaveBeenCalled();
  });

  it("does not produce account status if the session-scoped account request is rejected", async () => {
    mocks.listAccounts.mockRejectedValue(new Error("UNAUTHORIZED"));
    await expect(UserMenu({ name: "Alison" })).rejects.toThrow("UNAUTHORIZED");
  });
});
