import "server-only";

import { prismaAdapter } from "@better-auth/prisma-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";

import { prisma } from "./prisma";

const secret = process.env.BETTER_AUTH_SECRET;
const baseURL = process.env.BETTER_AUTH_URL;
const githubClientId = process.env.GITHUB_CLIENT_ID;
const githubClientSecret = process.env.GITHUB_CLIENT_SECRET;

if (!secret || secret.length < 32) {
  throw new Error("BETTER_AUTH_SECRET must contain at least 32 characters.");
}

if (!baseURL) {
  throw new Error("BETTER_AUTH_URL is required.");
}

if (Boolean(githubClientId) !== Boolean(githubClientSecret)) {
  throw new Error("Set both GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET.");
}

export const auth = betterAuth({
  appName: "Finance Planner",
  secret,
  baseURL,
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  // Email sign-in can be tested before GitHub OAuth credentials are configured.
  socialProviders:
    githubClientId && githubClientSecret
      ? { github: { clientId: githubClientId, clientSecret: githubClientSecret } }
      : {},
  // Keep last: this forwards auth cookies when using the server API in actions.
  plugins: [nextCookies()],
});
