"use client";
import { useState } from "react";
import Link from "next/link";

export default function Reset() {
  const [username, setUsername] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newCode, setNewCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const r = await fetch("/api/reset", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, recoveryCode, newPassword }),
    });
    if (r.ok) setNewCode((await r.json()).recoveryCode);
    else setErr(await r.text());
    setBusy(false);
  }

  if (newCode)
    return (
      <div style={{ maxWidth: 380, margin: "10vh auto" }}>
        <h1>Password changed</h1>
        <p>Your old recovery code no longer works. Save this new one:</p>
        <div className="card"><h2 style={{ letterSpacing: 1 }}>{newCode}</h2></div>
        <Link href="/login">Go to login</Link>
      </div>
    );

  return (
    <div style={{ maxWidth: 360, margin: "10vh auto" }}>
      <h1>Reset password</h1>
      <form onSubmit={submit}>
        <input placeholder="Username" value={username} autoCapitalize="none"
          onChange={(e) => setUsername(e.target.value)} />
        <input placeholder="Recovery code (XXXXX-XXXXX-XXXXX-XXXXX)" value={recoveryCode}
          style={{ marginTop: 8 }} onChange={(e) => setRecoveryCode(e.target.value)} />
        <input type="password" placeholder="New password (min 8 characters)" value={newPassword}
          style={{ marginTop: 8 }} onChange={(e) => setNewPassword(e.target.value)} />
        <button disabled={busy || !username || !recoveryCode || !newPassword}>Reset password</button>
      </form>
      {err && <p className="err">{err}</p>}
      <p><Link href="/login">Back to login</Link></p>
    </div>
  );
}