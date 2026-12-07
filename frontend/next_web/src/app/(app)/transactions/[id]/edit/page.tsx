"use client";
import { useEffect, useState } from "react";
import { api, Category, Transaction, unwrap } from "@/lib/api";
import Link from "next/link";
import { useParams } from "next/navigation";

export default function EditTransaction() {
  const params = useParams<{ id: string }>();
  const [item,setItem]=useState<Transaction|null>(null); const [categories,setCategories]=useState<Category[]>([]); const [error,setError]=useState("");
  useEffect(()=>{ void Promise.all([api<{data:Transaction}>(`transactions/${params.id}`),api<{data:Category[]}>("categories")]).then(([a,b])=>{setItem(unwrap(a));setCategories(unwrap(b));}).catch(e=>setError(e.message)); },[params.id]);
  if(error)return <p className="error">{error}</p>; if(!item)return <p>Memuat transaksi…</p>;
  return <><div className="page-heading"><div><p className="eyebrow">PENCATATAN</p><h1>Edit transaksi</h1></div><Link className="text-link" href="/transactions">← Kembali</Link></div>
  <EditForm item={item} categories={categories} /></>;
}
function EditForm({item,categories}:{item:Transaction;categories:Category[]}) {
 const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError("");const f=new FormData(e.currentTarget);const body=new FormData();body.set("category_id",String(f.get("category_id")));body.set("amount",String(f.get("amount")));body.set("description",String(f.get("description")||""));body.set("transaction_date",new Date(`${f.get("date")}T12:00:00`).toISOString());const file=(f.get("receipt") as File);if(file?.size){if(file.size>2*1024*1024){setError("Ukuran foto maksimal 2 MB.");setBusy(false);return;}if(!["image/jpeg","image/png"].includes(file.type)){setError("Foto nota harus JPG atau PNG.");setBusy(false);return;}body.set("receipt_image",file);}try{await api(`transactions/${item.id}`,{method:"PUT",body});window.location.href="/transactions";}catch(e){setError(e instanceof Error?e.message:"Gagal menyimpan");}finally{setBusy(false);}}
 const type=item.category_type||"expense";
 return <section className="panel form-panel"><form onSubmit={submit}><label>Nominal (Rp)<input name="amount" required inputMode="numeric" pattern="[0-9]{1,10}" defaultValue={Number(item.amount).toFixed(0)}/></label><label>Kategori<select name="category_id" defaultValue={item.category_id}>{categories.filter(c=>(c.type||c.transactionType?.name)?.toLowerCase()===type).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Tanggal<input name="date" type="date" required defaultValue={(item.transaction_date||item.created_at||"").slice(0,10)}/></label><label>Catatan<textarea name="description" rows={3} defaultValue={item.description||""}/></label><label>Ganti foto nota (JPG/PNG, maksimal 2 MB)<input name="receipt" type="file" accept="image/jpeg,image/png"/></label>{item.receipt_image&&<img className="receipt-preview" src={item.receipt_image} alt="Foto nota saat ini"/>}{error&&<p className="error">{error}</p>}<button className="button primary" disabled={busy}>{busy?"Menyimpan…":"Simpan perubahan"}</button></form></section>;
}
