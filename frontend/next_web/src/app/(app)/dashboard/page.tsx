"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, money, Transaction, unwrap } from "@/lib/api";
export default function DashboardPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]); const [error, setError] = useState(""); const [loading, setLoading] = useState(true);
  async function load() { setLoading(true); setError(""); try { const r = await api<{ data: Transaction[] }>("transactions"); setTransactions(unwrap(r)); } catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat data"); } finally { setLoading(false); } }
  useEffect(() => { void load(); }, []);
  const income = transactions.filter(t => t.category_type === "income").reduce((n,t) => n + Number(t.amount), 0);
  const expense = transactions.filter(t => t.category_type === "expense").reduce((n,t) => n + Number(t.amount), 0);
  return <><div className="page-heading"><div><p className="eyebrow">RINGKASAN USAHA</p><h1>Dashboard</h1><p className="muted">Pantau kondisi keuangan tokomu.</p></div><Link className="button primary" href="/transactions/new">＋ Catat transaksi</Link></div>
    <section className="summary-grid"><Summary title="Saldo saat ini" value={money(income-expense)} accent="blue" icon="◈"/><Summary title="Total pemasukan" value={money(income)} accent="green" icon="↙"/><Summary title="Total pengeluaran" value={money(expense)} accent="red" icon="↗"/></section>
    <section className="panel"><div className="panel-head"><div><h2>Transaksi terbaru</h2><p className="muted">Aktivitas keuangan usaha</p></div><Link href="/transactions" className="text-link">Lihat semua →</Link></div>
    {loading ? <div className="empty">Memuat transaksi…</div> : error ? <div className="empty"><p className="error">{error}</p><button className="button secondary" onClick={() => void load()}>Coba lagi</button></div> : transactions.length === 0 ? <div className="empty"><div className="empty-icon">↕</div><b>Belum ada transaksi</b><p className="muted">Mulai catat pemasukan atau pengeluaran pertamamu.</p></div> :
      <div className="table-wrap"><table><thead><tr><th>KATEGORI</th><th>TANGGAL</th><th>CATATAN</th><th>NOMINAL</th></tr></thead><tbody>{transactions.slice(0,5).map(t=><tr key={t.id}><td><span className={`type-dot ${t.category_type}`}></span>{t.category_name || "Transaksi"}</td><td>{new Date(t.transaction_date || t.created_at || "").toLocaleDateString("id-ID")}</td><td>{t.description || "—"}</td><td className={t.category_type === "income" ? "amount-positive" : "amount-negative"}>{t.category_type === "income" ? "+" : "−"}{money(t.amount)}</td></tr>)}</tbody></table></div>}</section>
  </>;
}
function Summary({ title, value, accent, icon }: { title: string; value: string; accent: string; icon: string }) { return <article className="summary-card"><div className={`summary-icon ${accent}`}>{icon}</div><p>{title}</p><strong>{value}</strong><small>Akumulasi seluruh transaksi</small></article>; }
