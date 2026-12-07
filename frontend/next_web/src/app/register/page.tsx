"use client";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { API_URL } from "@/lib/api";
export default function RegisterPage() {
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError(""); const f = new FormData(e.currentTarget);
    try {
      const r = await fetch(`${API_URL}/auth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: f.get("name"), email: f.get("email"), password: f.get("password") }) });
      const data = await r.json(); if (!r.ok) throw new Error(data.message || "Gagal mendaftar");
      localStorage.setItem("kaskita_token", data.token); localStorage.setItem("kaskita_user", JSON.stringify(data.data)); window.location.href = "/dashboard";
    } catch (err) { setError(err instanceof Error ? err.message : "Terjadi kesalahan"); } finally { setBusy(false); }
  }
  return <main className="auth-page"><form className="auth-card" onSubmit={submit}><div className="brand-mark">K</div><p className="eyebrow">KAS KITA</p><h1>Buat akun kasir</h1><p className="muted">Registrasi mandiri membuat akun dengan akses kasir.</p>
    <label>Nama<input name="name" required maxLength={120} /></label><label>Email<input name="email" type="email" required /></label><label>Kata sandi<input name="password" type="password" required minLength={8} /></label>
    {error && <p className="error">{error}</p>}<button className="button primary full" disabled={busy}>{busy ? "Memproses…" : "Daftar"}</button><p className="muted center">Sudah punya akun? <Link href="/login">Masuk</Link></p>
  </form></main>;
}
