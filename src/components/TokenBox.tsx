"use client";
import { useState } from "react";

export default function TokenBox() {
  const [token, setToken] = useState("");
  async function gen() {
    const r = await fetch("/api/token", { method: "POST" });
    if (r.ok) setToken((await r.json()).token);
  }
  return (
    <div className="card">
      <button onClick={gen}>{token ? "Generate a new token" : "Generate token"}</button>
      {token && (
        <>
          <p>Copy this now. It won't be shown again, and a new token stops the old one working.</p>
          <input readOnly value={token} onFocus={(e) => e.target.select()} />
        </>
      )}
    </div>
  );
}