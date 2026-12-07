"use client";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { API_URL } from "@/lib/api";

export default function LoginPage() {
  const [role, setRole] = useState<"cashier" | "owner">("cashier");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch(`${API_URL}/auth/${role === "owner" ? "owner/login" : "login"}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Gagal masuk");
      localStorage.setItem("kaskita_token", result.token);
      localStorage.setItem("kaskita_user", JSON.stringify(result.data));
      window.location.href = "/dashboard";
    } catch (e) { setError(e instanceof Error ? e.message : "Tidak dapat terhubung ke server"); }
    finally { setBusy(false); }
  }
  return <main className="auth-page"><form className="auth-card" onSubmit={submit}>
    <div className="brand-mark">K</div><p className="eyebrow">KAS KITA</p><h1>Masuk ke akun</h1><p className="muted">Kelola catatan keuangan usaha dengan mudah.</p>
    <label>Masuk sebagai<select value={role} onChange={e => setRole(e.target.value as "cashier" | "owner")}><option value="cashier">Kasir</option><option value="owner">Owner</option></select></label>
    <label>Email<input name="email" type="email" required placeholder="nama@email.com" /></label>
    <label>Kata sandi<input name="password" type="password" required minLength={6} placeholder="Kata sandi" /></label>
    {error && <p className="error">{error}</p>}<button className="button primary full" disabled={busy}>{busy ? "Memproses…" : "Masuk"}</button>
    <p className="muted center">Belum punya akun? <Link href="/register">Daftar sebagai kasir</Link></p>
  </form></main>;
}
