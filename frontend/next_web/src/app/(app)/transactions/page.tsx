"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, money, Transaction, unwrap } from "@/lib/api";

export default function TransactionsPage() {
  const [items, setItems] = useState<Transaction[]>([]); const [error, setError] = useState(""); const [query, setQuery] = useState("");
  async function load() { try { setItems(unwrap(await api<{data: Transaction[]}>("transactions"))); setError(""); } catch(e) { setError(e instanceof Error ? e.message : "Gagal memuat transaksi"); } }
  useEffect(() => { void load(); }, []);
  async function remove(item: Transaction) {
    if (!window.confirm(`Hapus transaksi ${item.category_name || ""}?`)) return;
    try { await api(`transactions/${item.id}`, { method: "DELETE" }); await load(); } catch(e) { window.alert(e instanceof Error ? e.message : "Gagal menghapus transaksi"); }
  }
  const filtered = items.filter(i => `${i.category_name} ${i.description} ${i.user_name}`.toLowerCase().includes(query.toLowerCase()));
  return <><div className="page-heading"><div><p className="eyebrow">PENCATATAN</p><h1>Transaksi</h1><p className="muted">Kelola pemasukan dan pengeluaran.</p></div><Link className="button primary" href="/transactions/new">＋ Catat transaksi</Link></div>
    <section className="panel"><div className="panel-head"><div><h2>Semua transaksi</h2><p className="muted">{items.length} catatan</p></div><input className="search" placeholder="Cari transaksi…" value={query} onChange={e=>setQuery(e.target.value)}/></div>
      {error ? <div className="empty error">{error}<button className="button secondary" onClick={()=>void load()}>Coba lagi</button></div> : filtered.length === 0 ? <div className="empty">Tidak ada transaksi yang cocok.</div> :
      <div className="table-wrap"><table><thead><tr><th>KATEGORI</th><th>TANGGAL</th><th>CATATAN</th><th>OLEH</th><th>NOMINAL</th><th></th></tr></thead><tbody>{filtered.map(t=><tr key={t.id}><td><span className={`type-dot ${t.category_type}`}></span>{t.category_name || "Transaksi"}</td><td>{new Date(t.transaction_date || t.created_at || "").toLocaleDateString("id-ID")}</td><td>{t.description || "—"}</td><td>{t.user_name || "—"}</td><td className={t.category_type==="income"?"amount-positive":"amount-negative"}>{t.category_type==="income"?"+":"−"}{money(t.amount)}</td><td className="row-actions"><Link href={`/transactions/${t.id}/edit`} aria-label="Edit">Edit</Link><button onClick={()=>void remove(t)}>Hapus</button></td></tr>)}</tbody></table></div>}</section>
  </>;
}
