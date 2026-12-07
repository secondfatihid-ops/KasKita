"use client";
import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { api, Category, unwrap } from "@/lib/api";
export default function TransactionFormPage() {
  const [categories,setCategories]=useState<Category[]>([]); const [kind,setKind]=useState<"expense"|"income">("expense");
  const [error,setError]=useState(""); const [busy,setBusy]=useState(false); const [receipt,setReceipt]=useState<File|null>(null);
  useEffect(()=>{ void api<{data:Category[]}>("categories").then(r=>setCategories(unwrap(r))).catch(e=>setError(e.message)); },[]);
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError(""); const form=new FormData(e.currentTarget);
    const body=new FormData(); body.set("category_id",String(form.get("category_id"))); body.set("amount",String(form.get("amount"))); body.set("description",String(form.get("description")||"")); body.set("transaction_date",new Date(`${form.get("date")}T12:00:00`).toISOString()); if(receipt) body.set("receipt_image",receipt);
    try { await api("transactions",{method:"POST",body}); window.location.href="/transactions"; } catch(err) { setError(err instanceof Error?err.message:"Gagal menyimpan"); } finally {setBusy(false);}
  }
  const filtered=categories.filter(c=>(c.type || c.transactionType?.name)?.toLowerCase()===kind);
  return <><div className="page-heading"><div><p className="eyebrow">PENCATATAN</p><h1>Catat transaksi</h1></div><Link className="text-link" href="/transactions">← Kembali</Link></div><section className="panel form-panel"><form onSubmit={submit}>
    <div className="segmented"><button type="button" className={kind==="expense"?"selected expense":""} onClick={()=>setKind("expense")}>Pengeluaran</button><button type="button" className={kind==="income"?"selected income":""} onClick={()=>setKind("income")}>Pemasukan</button></div>
    <label>Nominal (Rp)<input name="amount" required inputMode="numeric" pattern="[0-9]{1,10}" placeholder="Contoh: 50000"/></label>
    <label>Kategori<select name="category_id" required defaultValue=""><option value="" disabled>Pilih kategori</option>{filtered.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>{filtered.length===0&&<small>Belum ada kategori untuk jenis ini.</small>}</label>
    <label>Tanggal<input name="date" type="date" required defaultValue={new Date().toISOString().slice(0,10)}/></label>
    <label>Catatan (opsional)<textarea name="description" rows={3} maxLength={5000} placeholder="Tambahkan keterangan transaksi"/></label>
    <label>Foto nota (JPG/PNG, maksimal 2 MB)<input type="file" accept="image/jpeg,image/png" onChange={e=>{const f=e.target.files?.[0]; if(f && f.size>2*1024*1024){setError("Ukuran foto maksimal 2 MB.");e.target.value="";return;}if(f&&!["image/jpeg","image/png"].includes(f.type)){setError("Foto nota harus JPG atau PNG.");e.target.value="";return;}setError("");setReceipt(f||null)}}/></label>
    {receipt&&<img className="receipt-preview" src={URL.createObjectURL(receipt)} alt="Pratinjau nota"/>}
    {error&&<p className="error">{error}</p>}<button className="button primary" disabled={busy||filtered.length===0}>{busy?"Menyimpan…":"Simpan transaksi"}</button>
  </form></section></>;
}
