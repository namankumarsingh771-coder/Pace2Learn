"use client";
import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

const Logo = () => (
  <h1 style={{ margin: "8px 0" }}>
    Pace<span style={{ color: "var(--accent)" }}>2</span>Learn
  </h1>
);

export default function Login() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const userOk = /^[a-z0-9_]{3,20}$/.test(username.trim().toLowerCase());
  const passOk = password.length >= 8;
  const canSubmit = mode === "login" ? !!username && !!password : userOk && passOk;

  async function login() {
    const res = await signIn("credentials", { username, password, redirect: false });
    if (res?.error) { setErr("Wrong username or password"); return; }
    router.push("/");
    router.refresh();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    if (mode === "register") {
      const r = await fetch("/api/register", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
      });
      if (!r.ok) setErr(await r.text());
      else setCode((await r.json()).recoveryCode);
    } else {
      await login();
    }
    setBusy(false);
  }

  if (code)
    return (
      <div style={{ maxWidth: 380, margin: "10vh auto" }}>
        <Logo />
        <h3>Save your recovery code</h3>
        <p>This is the only way to reset your password. It's shown once, so write it down or save it somewhere safe.</p>
        <div className="card"><h2 style={{ letterSpacing: 1 }}>{code}</h2></div>
        <button onClick={login}>I've saved it, continue</button>
        {err && <p className="err">{err}</p>}
      </div>
    );

  return (
    <div style={{ maxWidth: 360, margin: "10vh auto" }}>
      <Logo />
      <h3>{mode === "login" ? "Log in" : "Create account"}</h3>
      <form onSubmit={submit}>
        <input
          placeholder="Username"
          value={username}
          autoCapitalize="none"
          autoComplete="username"
          onChange={(e) => setUsername(e.target.value)}
        />
        <input
          type="password"
          placeholder={mode === "register" ? "Password (min 8 characters)" : "Password"}
          value={password}
          autoComplete={mode === "register" ? "new-password" : "current-password"}
          style={{ marginTop: 8 }}
          onChange={(e) => setPassword(e.target.value)}
        />
        {mode === "register" && (
          <p>
            <small>
              Username: 3 to 20 letters, numbers or _ (no spaces).<br />
              Password: at least 8 characters.
            </small>
          </p>
        )}
        <button disabled={busy || !canSubmit}>
          {mode === "login" ? "Log in" : "Sign up"}
        </button>
      </form>
      {err && <p className="err">{err}</p>}
      <p>
        {mode === "login" ? "New here? " : "Already have an account? "}
        <a
          href="#"
          onClick={(e) => { e.preventDefault(); setMode(mode === "login" ? "register" : "login"); setErr(""); }}
        >
          {mode === "login" ? "Create an account" : "Log in"}
        </a>
      </p>
      <p>
        {mode === "login" && (
          <>
            <Link href="/reset">Forgot password?</Link> ·{" "}
          </>
        )}
        <Link href="/privacy">Privacy</Link>
      </p>
    </div>
  );
}