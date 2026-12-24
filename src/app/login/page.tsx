"use client";

import { signIn } from "next-auth/react";
import { Github, ShieldCheck, ChartNoAxesCombined } from "lucide-react";
import { useState, useEffect } from "react";

export default function LoginPage() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => setError(new URLSearchParams(window.location.search).has("error")), []);
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-md items-center justify-center">
      <div className="w-full rounded-xl border bg-card p-8 text-center shadow-sm">
        <ChartNoAxesCombined className="mx-auto mb-5 h-12 w-12 text-green-600 dark:text-green-400" />
        <h2 className="text-2xl font-semibold">DevMetrics</h2>
        <p className="mt-2 text-sm text-muted-foreground">Private developer analytics</p>
        {error && <p role="alert" className="mt-5 rounded-lg border border-red-200 dark:border-red-900 p-3 text-sm text-red-600 dark:text-red-400">Access denied or sign-in failed. Use the authorized GitHub account and try again.</p>}
        <button type="button" disabled={pending}
          onClick={async () => {
            setPending(true);
            try { await signIn("github", { redirectTo: "/" }); }
            catch { setError(true); setPending(false); }
          }}
          className="mt-7 flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60">
          <Github className="h-5 w-5" /> {pending ? "Redirecting…" : "Sign in with GitHub"}
        </button>
        <p className="mt-5 flex items-center justify-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4" /> Authorized account only</p>
      </div>
    </section>
  );
}
