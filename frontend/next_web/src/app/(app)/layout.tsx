"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { User } from "@/lib/api";

export default function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const path = usePathname(); const [user, setUser] = useState<User | null>(null);
  useEffect(() => {
    const token = localStorage.getItem("kaskita_token"); const saved = localStorage.getItem("kaskita_user");
    if (!token || !saved) { window.location.replace("/login"); return; }
    try { setUser(JSON.parse(saved)); } catch { window.location.replace("/login"); }
  }, []);
  function logout() { localStorage.removeItem("kaskita_token"); localStorage.removeItem("kaskita_user"); window.location.href = "/login"; }
  const links = [{ href: "/dashboard", name: "Ringkasan", icon: "⌂" }, { href: "/transactions", name: "Transaksi", icon: "↕" }, { href: "/categories", name: "Kategori", icon: "▦" }];
  if (!user) return <div className="loading">Memuat sesi…</div>;
  return <div className="app-shell"><aside className="sidebar"><Link href="/dashboard" className="logo"><span className="brand-mark small">K</span><span>KasKita<small>Catatan keuangan</small></span></Link>
    <p className="nav-label">MENU</p><nav>{links.map(item => <Link key={item.href} className={`nav-link ${path === item.href ? "active" : ""}`} href={item.href}><span>{item.icon}</span>{item.name}</Link>)}</nav>
    <div className="side-bottom"><div className="profile"><div className="avatar">{user.name?.slice(0, 1).toUpperCase()}</div><div><b>{user.name}</b><small>{user.role === "owner" ? "Owner" : "Kasir"}</small></div></div><button className="logout" onClick={logout}>Keluar dari akun <span>↗</span></button></div>
  </aside><main className="main-area"><header className="topbar"><span>KasKita <span className="slash">/</span> {links.find(item => item.href === path)?.name || "Aplikasi"}</span><span className="role-pill">{user.role === "owner" ? "OWNER" : "KASIR"}</span></header><div className="content">{children}</div></main></div>;
}
