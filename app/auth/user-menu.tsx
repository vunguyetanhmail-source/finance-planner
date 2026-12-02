import { randomUUID } from "node:crypto";
import MilestoneNotifications from "../wishlist/milestone-notifications";
import { headers } from "next/headers";
import { auth } from "../../lib/auth";
import LinkGitHubButton from "./link-github-button";
import SignOutButton from "./sign-out-button";

export default async function UserMenu({ name }: { name: string }) {
  const githubEnabled = Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);
  // Better Auth authenticates this request and scopes the list to its session user.
  const accounts = githubEnabled
    ? await auth.api.listUserAccounts({ headers: await headers() })
    : [];
  const githubLinked = accounts.some((account) => account.providerId === "github");

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
      <MilestoneNotifications refreshKey={randomUUID()} />
      <p className="min-w-0 break-words text-sm text-slate-600">Xin chào, <span className="font-medium text-slate-900">{name}</span></p>
      <div className="flex flex-wrap items-center gap-4">
        {githubEnabled ? (
          githubLinked ? <p className="text-sm text-emerald-700">GitHub đã liên kết</p> : <LinkGitHubButton />
        ) : null}
        <SignOutButton />
      </div>
    </div>
  );
}
