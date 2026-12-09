"use client";

import { useActionState } from "react";
import { adminLogin, type LoginState } from "./actions";

export function LoginForm({ configured }: { configured: boolean }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(adminLogin, {});

  return (
    <form action={action} className="mt-8 space-y-4">
      <div>
        <label htmlFor="admin-password" className="block font-bold">
          Password
        </label>
        <input
          id="admin-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          disabled={!configured}
          className="mt-2 w-full rounded-sm border-2 border-rule bg-face px-4 py-3 text-lg focus:border-orange focus:outline-none disabled:bg-paper"
        />
      </div>
      {state.error && (
        <p role="alert" className="font-bold text-bad">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending || !configured}
        className="press w-full rounded-sm bg-navy px-5 py-3.5 text-lg font-bold text-face hover:bg-navy-soft disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
