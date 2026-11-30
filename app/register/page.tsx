import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getUser } from "../../lib/dal";
import AuthForm from "../auth/auth-form";

export default async function RegisterPage() {
  await connection();
  if (await getUser()) redirect("/dashboard");
  return <AuthForm mode="register" githubEnabled={Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET)} />;
}
