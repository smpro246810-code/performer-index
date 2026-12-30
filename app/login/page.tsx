import Link from "next/link";
import { LoginForm } from "@/components/login-form";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Login" };

export default function LoginPage() {
  return (
    <main className="login-shell">
      <Link className="brand login-brand" href="/" aria-label="Performer Index">
        <span className="brand__mark" aria-hidden="true">
          pi
        </span>
        <span className="brand__name">
          performer<span>index</span>
        </span>
      </Link>
      <section className="login-panel">
        <p className="eyebrow eyebrow--muted">INVITE-ONLY ACCESS</p>
        <h1>Welcome back.</h1>
        <p className="login-panel__description">
          Sign in with an account invited through Supabase Auth.
        </p>
        <LoginForm />
      </section>
      {/* <p className="login-footnote">Private performer collection</p> */}
    </main>
  );
}
