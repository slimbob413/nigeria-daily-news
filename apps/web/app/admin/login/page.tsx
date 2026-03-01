import { redirect } from "next/navigation";

import {
  createSessionToken,
  getSession,
  setSessionCookie,
  validateCredentials,
} from "../../../server/middleware/auth";
import { LoginForm } from "./form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: { error?: string };
}) {
  // Already logged in? Redirect to admin
  const session = await getSession();
  if (session) {
    redirect("/admin");
  }

  return (
    <main className="page-container">
      <div className="login-page">
        <div className="login-card">
          <h1 className="login-title">Admin Login</h1>
          <p className="login-subtitle">Nigeria Daily Newsroom</p>

          {searchParams.error && (
            <div className="login-error">Invalid email or password.</div>
          )}

          <LoginForm />
        </div>
      </div>
    </main>
  );
}
