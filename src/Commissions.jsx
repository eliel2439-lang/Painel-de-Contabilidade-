import React, { useEffect, useMemo, useState } from "react";
import { BadgeDollarSign, CalendarDays, Check, ChevronLeft, Clock, CreditCard, Edit3, KeyRound, Loader2, LockKeyhole, Plus, Receipt, Search, ShieldCheck, TrendingUp, Wallet, X } from "lucide-react";
import { entender } from "../lib/frase-venda.js";

const money = (v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const monthISO = () => todayISO().slice(0, 7);
const addMonths = (iso, n) => {
  const [y, m, d] = String(iso || todayISO()).split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1 + n, d || 1, 12, 0, 0);
  const last = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
  dt.setDate(Math.min(d || 1, last));
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
};
const dateBR = (iso) => {
  if (!iso) return "—";
  const [y, m, d] = String(iso).split("-");
  return y && m && d ? `${d}/${m}/${y}` : iso;
};
const n = (v) => Number(v) || 0;
const semAcento = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const maisDias = (iso, dias) => { const [y, m, d] = String(iso || todayISO()).split("-").map(Number); const x = new Date(y, m - 1, d + dias, 12); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
const FORMAS = [["entrega", "Após a entrega"], ["avista", "À vista"], ["cartao", "Cartão (qualquer parcela)"], ["pix2", "Pix em 2x"], ["pix3", "Pix em 3x"]];
// Cliente pagou, vendedor recebe no mesmo dia. Só o Pix parcelado divide a comissão.
const datasDeRepasse = (forma, venda, prazo) => {
  if (forma === "entrega") return [prazo || venda];
  const q = Number(String(forma).match(/^pix(\d+)$/)?.[1] || 1);
  return Array.from({ length: q }, (_, i) => addMonths(venda, i));
};
const dividir = (total, datas) => { const c = Math.round(n(total) * 100), b = Math.floor(c / datas.length); return datas.map((dueDate, i) => ({ id: "", amount: ((i === 0 ? c - b * (datas.length - 1) : b) / 100).toFixed(2), dueDate })); };
function lerFrase(texto, sellers) {
  const o = entender(texto, sellers);
  const px = String(o.payment || "").match(/^Pix em (\d+)x$/);
  const forma = px ? (Number(px[1]) <= 1 ? "avista" : `pix${px[1]}`) : (o.payment || "entrega");
  const seller = sellers.find((x) => semAcento(x) === semAcento(o.seller)) || sellers.find((x) => semAcento(x).split(" ")[0] === semAcento(o.seller).split(" ")[0]) || "";
  if (o.seller && !seller && !o.faltou.includes("o vendedor")) o.faltou.push(`o vendedor (não achei "${o.seller}")`);
  return { client: o.client, phone: o.phone || "", saleValue: o.value ? String(o.value) : "", seller, forma, prazo: maisDias(todayISO(), o.prazo || 10), rate: o.commissionPct ?? 50, faltou: o.faltou.filter((x) => x !== "o serviço") };
}

// Só dá para saber que o cliente não pagou quando a venda tem projeto no Gestão 360.
const esperaCliente = (s) => (s?.origem === "g360" ? !s.clientePagou : !!s?.andamento && !s.andamento.pago);

function derive(data) {
  const sales = Array.isArray(data?.sales) ? data.sales : [];
  const installments = Array.isArray(data?.installments) ? data.installments : [];
  const payments = Array.isArray(data?.payments) ? data.payments : [];
  const byInstPay = {};
  for (const p of payments) {
    if (p?.voided) continue;
    byInstPay[p.installmentId] ||= [];
    byInstPay[p.installmentId].push(p);
  }
  const saleMap = Object.fromEntries(sales.map((s) => [s.id, s]));
  const today = todayISO();
  const enrichedInstallments = installments.map((inst) => {
    const pays = byInstPay[inst.id] || [];
    const paid = pays.reduce((sum, p) => sum + n(p.amount), 0);
    const total = n(inst.amount);
    const remaining = Math.max(0, Math.round((total - paid) * 100) / 100);
    const sale = saleMap[inst.saleId];
    let status = "scheduled";
    if (sale?.status === "cancelled") status = paid >= total - 0.005 ? "paid" : "cancelled";
    else if (remaining <= 0.005) status = "paid";
    else if (inst.dueDate && inst.dueDate < today) status = "overdue";
    else if (inst.dueDate === today) status = "receivable";
    else status = "scheduled";
    return { ...inst, payments: pays, paid, remaining, status, sale };
  });
  const bySaleInst = {};
  for (const inst of enrichedInstallments) {
    bySaleInst[inst.saleId] ||= [];
    bySaleInst[inst.saleId].push(inst);
  }
  const enrichedSales = sales.map((sale) => {
    const parts = (bySaleInst[sale.id] || []).sort((a, b) => n(a.number) - n(b.number));
    const paid = parts.reduce((sum, x) => sum + x.paid, 0);
    const open = sale.status === "cancelled" ? 0 : parts.reduce((sum, x) => sum + x.remaining, 0);
    return { ...sale, installments: parts, paid, open };
  });
  return { sales: enrichedSales, installments: enrichedInstallments, payments, audit: data?.audit || [] };
}

function statusLabel(status) {
  if (status === "paid") return ["Paga", "#4f9d69", "#1c2a22"];
  if (status === "overdue") return ["Vencida", "#e0736a", "#2a1c1c"];
  if (status === "cancelled") return ["Cancelada", "#8b95a6", "#20252e"];
  if (status === "receivable") return ["A receber", "#e0a458", "#2a2418"];
  return ["Programada", "#7aa2c9", "#1e2733"];
}

function StatusPill({ status }) {
  const [label, color, bg] = statusLabel(status);
  return <span className="text-[10px] font-semibold px-2 py-1 rounded-full" style={{ color, background: bg, border: `1px solid ${color}55` }}>{label}</span>;
}

function SummaryCard({ label, value, accent = "#f8fafc", sub }) {
  return (
    <div className="rounded-xl px-4 py-3 min-w-0" style={{ background: "#1c222c", border: "1px solid #2c3444" }}>
      <div className="mono text-lg font-bold truncate" style={{ color: accent }}>{value}</div>
      <div className="text-[10px] text-slate-500 mt-0.5">{label}</div>
      {sub && <div className="text-[10px] text-slate-600 mt-1">{sub}</div>}
    </div>
  );
}

function makeInstallments(total, qty, firstDate) {
  const cents = Math.round(n(total) * 100);
  const q = Math.max(1, Math.min(24, Math.floor(n(qty) || 1)));
  const base = Math.floor(cents / q);
  let rest = cents - base * q;
  return Array.from({ length: q }, (_, i) => {
    const amount = base + (rest > 0 ? 1 : 0);
    if (rest > 0) rest--;
    return { id: "", amount: (amount / 100).toFixed(2), dueDate: addMonths(firstDate || todayISO(), i) };
  });
}

function SaleForm({ sellers, editing, draft, onSave, onCancel }) {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [qty, setQty] = useState(1);
  const [firstDue, setFirstDue] = useState(todayISO());

  // Inicializa o formulário somente quando ele é aberto para uma venda diferente.
  // A lista de vendedores é atualizada periodicamente pelo bootstrap do painel;
  // ela NÃO pode reinicializar o rascunho enquanto o usuário está digitando.
  useEffect(() => {
    if (editing) {
      const editingComputed = editing.commissionType === "percent" ? (n(editing.saleValue) * n(editing.commissionRate) / 100) : n(editing.commissionValue);
      const inferredManual = editing.commissionType === "percent" && Math.abs(n(editing.commissionValue) - editingComputed) > 0.005;
      setForm({
        id: editing.id, seller: editing.seller || sellers[0] || "", client: editing.client || "", phone: editing.phone || "",
        saleDate: editing.saleDate || todayISO(), saleValue: String(editing.saleValue || ""), commissionType: editing.commissionType || "fixed",
        commissionRate: String(editing.commissionRate || ""), commissionValue: String(editing.commissionValue || ""),
        commissionManual: editing.commissionManual === true || inferredManual, notes: editing.notes || "",
        installments: (editing.installments || []).map((x) => ({ id: x.id, amount: String(x.amount), dueDate: x.dueDate })),
      });
      setQty(Math.max(1, editing.installments?.length || 1));
      setFirstDue(editing.installments?.[0]?.dueDate || todayISO());
    } else {
      setForm({ id: "", seller: draft ? draft.seller : "", client: draft?.client || "", phone: draft?.phone || "", saleDate: todayISO(), saleValue: draft?.saleValue || "", commissionType: "percent", commissionRate: String(draft?.rate ?? 50), commissionValue: "", commissionManual: false, notes: "", forma: draft?.forma || "entrega", prazo: draft?.prazo || maisDias(todayISO(), 10), auto: true, installments: [] });
      setQty(1); setFirstDue(todayISO());
    }
    // O componente é desmontado ao fechar o formulário. Alterar vendedores durante
    // um formulário aberto não deve apagar o rascunho.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing?.id]);

  if (!form) return null;
  const computed = form.commissionType === "percent" ? (n(form.saleValue) * n(form.commissionRate) / 100) : n(form.commissionValue);
  // Percentual usa o cálculo automático por padrão. O valor final só vira exceção
  // quando o administrador marca isso ao preencher manualmente o campo opcional.
  const commissionValue = form.commissionType === "percent"
    ? (form.commissionManual ? n(form.commissionValue) : computed)
    : n(form.commissionValue);
  const update = (k, v) => setForm((old) => ({ ...old, [k]: v }));
  const parcelas = form.auto ? dividir(commissionValue, datasDeRepasse(form.forma, form.saleDate, form.prazo)) : form.installments;
  const vendaMinha = semAcento(form.seller) === "eliel";
  const generate = () => setForm((old) => ({ ...old, auto: false, installments: makeInstallments(commissionValue, qty, firstDue) }));
  const payloadFor = (force = false) => {
    const installments = parcelas.map((x) => ({ ...x, amount: n(x.amount), dueDate: x.dueDate }));
    // Facilita a comissão simples: se existe uma única parcela ainda vazia,
    // ela assume automaticamente o valor total da comissão no momento de salvar.
    if (installments.length === 1 && n(installments[0].amount) <= 0 && commissionValue > 0) installments[0].amount = commissionValue;
    return { ...form, commissionValue, commissionManual: form.commissionType === "percent" && !!form.commissionManual, force, installments };
  };
  const submit = async () => {
    if (saving) return;
    if (!form.seller) { setError("Escolha o vendedor."); return; }
    if (vendaMinha) { setError("Venda sua não tem comissão, então não entra aqui."); return; }
    if (!form.client.trim() || n(form.saleValue) <= 0) { setError("Preencha o cliente e o valor da venda."); return; }
    setSaving(true); setError("");
    try {
      try {
        await onSave(payloadFor(false));
      } catch (e) {
        const msg = String(e?.message || e);
        if (e?.status === 409 && /semelhante/i.test(msg) && window.confirm("Já existe uma venda semelhante cadastrada. Deseja cadastrar mesmo assim?")) {
          await onSave(payloadFor(true));
        } else {
          throw e;
        }
      }
      onCancel();
    } catch (e) {
      setError(String(e?.message || e));
    } finally { setSaving(false); }
  };

  return (
    <div className="rounded-2xl p-4 mb-5" style={{ background: "#191d25", border: "1px solid #3a465a" }}>
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <div className="text-sm font-semibold text-slate-100">{editing ? "Editar venda/comissão" : "Cadastrar nova venda"}</div>
          <div className="text-[11px] text-slate-500">Confira e salve. O dia de pagar já sai sozinho.</div>
        </div>
        <button onClick={onCancel} className="text-slate-500 hover:text-slate-200"><X size={18}/></button>
      </div>
      {error && <div className="mb-3 rounded-lg px-3 py-2 text-xs text-[#f0a89f]" style={{ background: "#2a1c1c", border: "1px solid #7f3d38" }}>{error}</div>}
      {draft?.faltou?.length > 0 && !editing && <div className="mb-3 rounded-lg px-3 py-2 text-xs text-[#e8c07d]" style={{ background: "#2a2418", border: "1px solid #6b5527" }}>Faltou {draft.faltou.join(", ")}. Complete abaixo.</div>}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <label className="text-[11px] text-slate-500">Cliente<input value={form.client} onChange={(e)=>update("client",e.target.value)} className="mt-1 w-full rounded-lg px-3 py-2 text-sm text-slate-100" style={{background:"#10141a",border:"1px solid #2c3444"}} /></label>
        <label className="text-[11px] text-slate-500">Valor da venda<input type="number" step="0.01" value={form.saleValue} onChange={(e)=>update("saleValue",e.target.value)} className="mt-1 w-full rounded-lg px-3 py-2 text-sm text-slate-100" style={{background:"#10141a",border:"1px solid #2c3444"}} /></label>
        <label className="text-[11px] text-slate-500">Vendedor<select value={form.seller} onChange={(e)=>update("seller",e.target.value)} className="mt-1 w-full rounded-lg px-3 py-2 text-sm text-slate-100" style={{background:"#10141a",border:"1px solid #2c3444"}}>{!form.seller&&<option value="">Escolha…</option>}{sellers.map(v=><option key={v}>{v}</option>)}</select></label>
        {!editing && <label className="text-[11px] text-slate-500">Cliente paga<select value={form.forma} onChange={(e)=>setForm(old=>({...old,forma:e.target.value,auto:true}))} className="mt-1 w-full rounded-lg px-3 py-2 text-sm text-slate-100" style={{background:"#10141a",border:"1px solid #2c3444"}}>{FORMAS.map(([k,t])=><option key={k} value={k}>{t}</option>)}{!FORMAS.some(x=>x[0]===form.forma)&&<option value={form.forma}>Pix em {form.forma.slice(3)}x</option>}</select></label>}
        {!editing && form.forma === "entrega" && <label className="text-[11px] text-slate-500">Prazo de entrega<input type="date" value={form.prazo} onChange={(e)=>setForm(old=>({...old,prazo:e.target.value,auto:true}))} className="mt-1 w-full rounded-lg px-3 py-2 text-sm text-slate-100" style={{background:"#10141a",border:"1px solid #2c3444"}} /></label>}
        {form.commissionType === "percent" ? <label className="text-[11px] text-slate-500">Comissão (%)<input type="number" min="0" max="100" step="0.01" value={form.commissionRate} onChange={(e)=>update("commissionRate",e.target.value)} className="mt-1 w-full rounded-lg px-3 py-2 text-sm text-slate-100" style={{background:"#10141a",border:"1px solid #2c3444"}} /></label> : <label className="text-[11px] text-slate-500">Comissão total<input type="number" step="0.01" value={form.commissionValue} onChange={(e)=>update("commissionValue",e.target.value)} className="mt-1 w-full rounded-lg px-3 py-2 text-sm text-slate-100" style={{background:"#10141a",border:"1px solid #2c3444"}} /></label>}
      </div>
      <div className="mt-4 rounded-xl px-4 py-3 flex items-center justify-between gap-3 flex-wrap" style={{background:"#10141a",border:"1px solid #3a465a"}}>
        {vendaMinha ? <div className="text-sm text-slate-300">Venda sua, sem comissão. Não precisa lançar aqui.</div> : <>
          <div><div className="text-[11px] text-slate-500">Comissão{form.seller?` de ${form.seller}`:""}</div><div className="mono text-2xl font-bold text-[#e0a458]">{money(commissionValue)}</div>{form.commissionType === "percent" && form.commissionManual && <div className="text-[10px] text-[#e0a458]">Valor manual · pelo percentual seria {money(computed)}</div>}</div>
          <div className="text-right"><div className="text-[11px] text-slate-500">{parcelas.length>1?"Dias de pagar":"Dia de pagar"}</div>{parcelas.map((x,i)=><div key={i} className="text-sm font-semibold text-slate-100">{dateBR(x.dueDate)}{parcelas.length>1&&<span className="mono text-slate-400"> · {money(x.amount)}</span>}</div>)}</div></>}
      </div>
      <details className="mt-3" open={!!editing}><summary className="text-xs text-slate-400 cursor-pointer py-1">Mais opções</summary>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-2">
        <label className="text-[11px] text-slate-500">Telefone (opcional)<input value={form.phone} onChange={(e)=>update("phone",e.target.value)} className="mt-1 w-full rounded-lg px-3 py-2 text-sm text-slate-100" style={{background:"#10141a",border:"1px solid #2c3444"}} /></label>
        <label className="text-[11px] text-slate-500">Data da venda<input type="date" value={form.saleDate} onChange={(e)=>update("saleDate",e.target.value)} className="mt-1 w-full rounded-lg px-3 py-2 text-sm text-slate-100" style={{background:"#10141a",border:"1px solid #2c3444"}} /></label>
        <label className="text-[11px] text-slate-500">Tipo de comissão<select value={form.commissionType} onChange={(e)=>setForm(old=>({...old,commissionType:e.target.value,commissionManual:e.target.value==="percent"?false:old.commissionManual}))} className="mt-1 w-full rounded-lg px-3 py-2 text-sm text-slate-100" style={{background:"#10141a",border:"1px solid #2c3444"}}><option value="fixed">Valor fixo</option><option value="percent">Percentual</option></select></label>
        {form.commissionType === "percent" && <label className="text-[11px] text-slate-500">Comissão final (opcional)<input type="number" step="0.01" value={form.commissionManual ? form.commissionValue : ""} onChange={(e)=>setForm(old=>({...old,commissionValue:e.target.value,commissionManual:e.target.value!==""}))} placeholder={`Automática: ${money(computed)}`} className="mt-1 w-full rounded-lg px-3 py-2 text-sm text-slate-100" style={{background:"#10141a",border:"1px solid #2c3444"}} /><span className="block mt-1 text-[9px] text-slate-600">Deixe vazio para usar o percentual calculado. Preencha apenas quando quiser uma exceção manual.</span></label>}
      </div>
      <label className="block text-[11px] text-slate-500 mt-3">Observações<textarea value={form.notes} onChange={(e)=>update("notes",e.target.value)} rows={2} className="mt-1 w-full rounded-lg px-3 py-2 text-sm text-slate-100" style={{background:"#10141a",border:"1px solid #2c3444"}} /></label>
      <div className="mt-4 rounded-xl p-3" style={{background:"#14181f",border:"1px solid #2c3444"}}>
        <div className="flex items-end gap-2 flex-wrap mb-3">
          <label className="text-[11px] text-slate-500">Parcelas<input type="number" min="1" max="24" value={qty} onChange={(e)=>setQty(e.target.value)} className="mt-1 block w-24 rounded-lg px-2 py-2" style={{background:"#10141a",border:"1px solid #2c3444"}} /></label>
          <label className="text-[11px] text-slate-500">Primeiro vencimento<input type="date" value={firstDue} onChange={(e)=>setFirstDue(e.target.value)} className="mt-1 block rounded-lg px-2 py-2" style={{background:"#10141a",border:"1px solid #2c3444"}} /></label>
          <button onClick={()=>{generate();}} type="button" className="px-3 py-2 rounded-lg text-xs font-semibold text-[#14181f]" style={{background:"#e0a458"}}>Gerar parcelas</button>
          <span className="text-[10px] text-slate-600">As datas e valores podem ser ajustados individualmente antes de salvar.</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
          {parcelas.map((part, i)=><div key={part.id || i} className="flex gap-2 items-end rounded-lg p-2" style={{background:"#10141a",border:"1px solid #232a36"}}><label className="text-[10px] text-slate-500 flex-1">Parcela {i+1}<input type="number" step="0.01" value={part.amount} onChange={(e)=>setForm(o=>({...o,auto:false,installments:parcelas.map((x,j)=>j===i?{...x,amount:e.target.value}:x)}))} className="mt-1 w-full bg-transparent text-sm" /></label><label className="text-[10px] text-slate-500 flex-1">Vencimento<input type="date" value={part.dueDate} onChange={(e)=>setForm(o=>({...o,auto:false,installments:parcelas.map((x,j)=>j===i?{...x,dueDate:e.target.value}:x)}))} className="mt-1 w-full bg-transparent text-sm" /></label></div>)}
        </div>
        <div className="text-[11px] mt-2 text-slate-500">Soma das parcelas: <span className="mono text-slate-200">{money(parcelas.reduce((s,x)=>s+n(x.amount),0))}</span> · comissão: <span className="mono text-slate-200">{money(commissionValue)}</span></div>
      </div>
      </details>
      {editing?.paid > 0 && <div className="mt-3 text-[11px] text-[#e0a458]">Esta comissão já possui pagamento. Por segurança, vendedor, valores e estrutura de parcelas ficam travados pelo servidor; dados descritivos ainda podem ser corrigidos.</div>}
      <div className="flex justify-end gap-2 mt-4"><button onClick={onCancel} className="px-3 py-2 rounded-lg text-xs text-slate-400" style={{border:"1px solid #2c3444"}}>Cancelar</button><button onClick={submit} disabled={saving} className="px-4 py-2 rounded-lg text-xs font-bold text-[#14181f] flex items-center gap-1.5" style={{background:"#e0a458",opacity:saving?.7:1}}>{saving?<Loader2 size={13} className="animate-spin"/>:<Check size={13}/>} Salvar venda</button></div>
    </div>
  );
}

function PaymentEditor({ inst, onPay, onClose }) {
  const [amount, setAmount] = useState(inst.remaining.toFixed(2));
  const [paidAt, setPaidAt] = useState(todayISO());
  const [method, setMethod] = useState("Pix");
  const [notes, setNotes] = useState("");
  const [saving,setSaving]=useState(false); const [error,setError]=useState("");
  const submit=async()=>{if(saving)return;setSaving(true);setError("");try{await onPay({installmentId:inst.id,amount:n(amount),paidAt,method,notes});onClose();}catch(e){setError(String(e?.message||e));}finally{setSaving(false)}};
  return <div className="mt-2 rounded-lg p-3" style={{background:"#10141a",border:"1px solid #3a465a"}}>{error&&<div className="text-[11px] text-[#f0a89f] mb-2">{error}</div>}<div className="grid grid-cols-2 md:grid-cols-4 gap-2"><input type="number" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} className="rounded-lg px-2 py-2 text-xs" style={{background:"#191d25",border:"1px solid #2c3444"}}/><input type="date" value={paidAt} onChange={e=>setPaidAt(e.target.value)} className="rounded-lg px-2 py-2 text-xs" style={{background:"#191d25",border:"1px solid #2c3444"}}/><input value={method} onChange={e=>setMethod(e.target.value)} placeholder="Forma: Pix" className="rounded-lg px-2 py-2 text-xs" style={{background:"#191d25",border:"1px solid #2c3444"}}/><input value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Observação" className="rounded-lg px-2 py-2 text-xs" style={{background:"#191d25",border:"1px solid #2c3444"}}/></div><div className="flex justify-end gap-2 mt-2"><button onClick={onClose} className="text-xs text-slate-500">fechar</button><button onClick={submit} disabled={saving} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#14181f]" style={{background:"#4f9d69"}}>{saving?"salvando…":"Confirmar pagamento"}</button></div></div>;
}

function CommissionCalendar({ installments, month, setMonth, selectedDay, setSelectedDay }) {
  const [year, mon] = month.split("-").map(Number);
  const first = new Date(year, mon-1, 1, 12);
  const offset=(first.getDay()+6)%7;
  const days=new Date(year,mon,0).getDate();
  const byDay={};
  for(const x of installments){ if(!x.dueDate?.startsWith(month))continue; byDay[x.dueDate]||=[];byDay[x.dueDate].push(x); }
  const cells=[...Array(offset).fill(null),...Array.from({length:days},(_,i)=>i+1)];
  return <div><div className="flex items-center justify-between gap-2 mb-3"><button onClick={()=>setMonth(addMonths(`${month}-01`,-1).slice(0,7))} className="w-8 h-8 rounded-lg" style={{border:"1px solid #2c3444"}}>‹</button><input type="month" value={month} onChange={e=>setMonth(e.target.value)} className="rounded-lg px-2 py-1.5 text-xs" style={{background:"#10141a",border:"1px solid #2c3444"}}/><button onClick={()=>setMonth(addMonths(`${month}-01`,1).slice(0,7))} className="w-8 h-8 rounded-lg" style={{border:"1px solid #2c3444"}}>›</button></div><div className="grid grid-cols-7 gap-1 text-center mb-1">{["SEG","TER","QUA","QUI","SEX","SÁB","DOM"].map(x=><div key={x} className="text-[8px] text-slate-600">{x}</div>)}</div><div className="grid grid-cols-7 gap-1">{cells.map((day,i)=>{if(!day)return <div key={`b${i}`} />;const iso=`${month}-${String(day).padStart(2,"0")}`;const items=byDay[iso]||[];const value=items.reduce((s,x)=>s+x.remaining,0);const overdue=items.some(x=>x.status==="overdue");const paid=items.length>0&&items.every(x=>x.status==="paid");return <button key={iso} onClick={()=>setSelectedDay(iso)} className="min-h-[58px] rounded-lg p-1 text-left" style={{background:selectedDay===iso?"#252d3a":overdue?"#2a1c1c":paid?"#1c2a22":"#14181f",border:`1px solid ${selectedDay===iso?"#e0a458":"#2c3444"}`}}><div className="text-[9px] text-slate-500">{day}</div>{items.length>0&&<><div className="mono text-[9px] text-slate-200 mt-1 truncate">{money(value)}</div><div className="text-[8px] text-slate-600">{items.length} com.</div></>}</button>})}</div></div>;
}


function CommissionAccessRow({ seller, access, onSave }) {
  const [login, setLogin] = useState(access?.login || "");
  const [password, setPassword] = useState("");
  const [active, setActive] = useState(access?.configured ? access?.active !== false : true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { setLogin(access?.login || ""); setActive(access?.configured ? access?.active !== false : true); }, [access?.login, access?.active, access?.configured]);
  const submit = async () => {
    setError(""); setMessage(""); setSaving(true);
    try {
      await onSave({ seller, login: login.trim(), password, active });
      setPassword(""); setMessage("Acesso salvo ✓");
      setTimeout(() => setMessage(""), 1800);
    } catch (e) { setError(String(e?.message || e)); }
    finally { setSaving(false); }
  };
  return <div className="rounded-xl p-3" style={{background:"#14181f",border:"1px solid #2c3444"}}>
    <div className="flex items-start justify-between gap-2 mb-3"><div><div className="font-semibold text-sm text-slate-100">{seller}</div><div className="text-[10px] mt-0.5" style={{color:access?.configured?(access?.active?"#4f9d69":"#8b95a6"):"#e0a458"}}>{access?.configured?(access?.active?"Acesso ativo":"Acesso bloqueado"):"Ainda não configurado"}</div></div><ShieldCheck size={16} className={access?.configured&&access?.active?"text-[#4f9d69]":"text-slate-600"}/></div>
    <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-2 items-end">
      <label className="block"><span className="text-[10px] text-slate-500">Login</span><input value={login} onChange={e=>setLogin(e.target.value.replace(/\s/g,""))} placeholder="ex.: guilherme" className="mt-1 w-full rounded-lg px-3 py-2 text-xs" style={{background:"#10141a",border:"1px solid #2c3444"}}/></label>
      <label className="block"><span className="text-[10px] text-slate-500">{access?.configured?"Nova senha (deixe vazio para manter)":"Senha"}</span><input type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="new-password" className="mt-1 w-full rounded-lg px-3 py-2 text-xs" style={{background:"#10141a",border:"1px solid #2c3444"}}/></label>
      <button onClick={submit} disabled={saving} className="px-4 py-2 rounded-lg text-xs font-bold text-[#14181f] h-[34px]" style={{background:"#e0a458",opacity:saving ? 0.65 : 1}}>{saving?"salvando…":"Salvar"}</button>
    </div>
    <label className="mt-3 flex items-center gap-2 text-[11px] text-slate-400 cursor-pointer"><input type="checkbox" checked={active} onChange={e=>setActive(e.target.checked)}/><span>Permitir que este vendedor entre no Portal de Comissões</span></label>
    {error&&<div className="text-[10px] text-[#e0736a] mt-2">{error}</div>}{message&&<div className="text-[10px] text-[#4f9d69] mt-2">{message}</div>}
  </div>;
}

function CommissionAccessManager({ sellers, accesses, onSave }) {
  const [open,setOpen]=useState(false);
  const bySeller=useMemo(()=>Object.fromEntries((accesses||[]).map(x=>[x.seller,x])),[accesses]);
  const configured=(accesses||[]).filter(x=>x.configured&&x.active).length;
  return <div className="rounded-2xl p-4 mb-5" style={{background:"#191d25",border:"1px solid #232a36"}}>
    <button onClick={()=>setOpen(v=>!v)} className="w-full flex items-center justify-between gap-3 text-left">
      <div className="flex items-center gap-3"><div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{background:"#2a2418",color:"#e0a458"}}><LockKeyhole size={17}/></div><div><div className="text-sm font-semibold text-slate-100">Acessos do Portal de Comissões</div><div className="text-[10px] text-slate-500 mt-0.5">Crie login e senha individual. O vendedor verá somente as próprias comissões.</div></div></div>
      <div className="text-right shrink-0"><div className="mono text-sm text-[#e0a458]">{configured}/{(sellers||[]).length}</div><div className="text-[9px] text-slate-600">ativos</div></div>
    </button>
    {open&&<div className="mt-4"><div className="flex items-center gap-2 rounded-xl px-3 py-2 mb-3 text-[10px] text-slate-400" style={{background:"#10141a",border:"1px solid #2c3444"}}><KeyRound size={13} className="text-[#e0a458]"/><span>A senha nunca é exibida depois de salva. Para trocar, informe uma nova senha e salve novamente.</span></div><div className="space-y-2">{(sellers||[]).length? (sellers||[]).map(seller=><CommissionAccessRow key={seller} seller={seller} access={bySeller[seller]} onSave={onSave}/>) : <div className="text-xs text-slate-500 py-3">Cadastre um vendedor primeiro.</div>}</div></div>}
  </div>;
}

function QuickSale({ onRead }) {
  const [texto, setTexto] = useState("");
  return <form onSubmit={(e) => { e.preventDefault(); if (!texto.trim()) return; onRead(texto.trim()); setTexto(""); }} className="rounded-2xl p-4 mb-5" style={{ background: "#191d25", border: "1px solid #3a465a" }}>
    <label className="block text-xs font-semibold text-slate-300 mb-2" htmlFor="frase-venda">Vendedor fechou? Escreva do seu jeito</label>
    <div className="flex gap-2"><input id="frase-venda" autoComplete="off" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Silva fechou 499 vendedor Guilherme pagamento após entrega prazo 10 dias" className="flex-1 min-w-0 rounded-lg px-3 py-3 text-sm text-slate-100" style={{ background: "#10141a", border: "1px solid #2c3444" }} /><button className="px-5 rounded-lg text-sm font-bold text-[#14181f]" style={{ background: "#e0a458" }}>Lançar</button></div>
  </form>;
}

function PayRow({ x, today, onPay, onOpen }) {
  const [confirma, setConfirma] = useState(false); const [saving, setSaving] = useState(false); const [error, setError] = useState("");
  const espera = esperaCliente(x.sale);
  const dias = Math.round((new Date(`${x.dueDate}T12:00:00`) - new Date(`${today}T12:00:00`)) / 864e5);
  const [txt, cor] = espera ? [dias < 0 ? "Cliente ainda não pagou" : `Cliente paga em ${dateBR(x.dueDate).slice(0, 5)}`, "#7aa2c9"] : dias < 0 ? [`Venceu há ${-dias} ${dias === -1 ? "dia" : "dias"}`, "#e0736a"] : dias === 0 ? ["Pagar hoje", "#e0a458"] : [`Em ${dias} ${dias === 1 ? "dia" : "dias"}`, "#4f9d69"];
  const pagar = async () => { if (saving) return; setSaving(true); setError(""); try { await onPay({ installmentId: x.id, amount: x.remaining, paidAt: today, method: "Pix", notes: "" }); } catch (e) { setError(String(e?.message || e)); setSaving(false); setConfirma(false); } };
  return <div className="border-t py-3" style={{ borderColor: "#232a36" }}>
    <div className="flex items-center gap-3 flex-wrap">
      <button onClick={() => onOpen(x.sale)} className="flex-1 min-w-[150px] text-left"><div className="text-sm font-semibold text-slate-100">{x.sale?.seller}</div><div className="text-[11px] text-slate-500">{x.sale?.client}{(x.sale?.installments?.length || 1) > 1 || x.number > 1 ? ` · parcela ${x.number}` : ""}</div></button>
      <div className="text-right"><div className="mono text-base font-bold text-slate-100">{money(x.remaining)}</div><div className="text-[11px] font-semibold" style={{ color: cor }}>{txt} · {dateBR(x.dueDate)}</div></div>
      {confirma ? <div className="flex gap-1.5"><button onClick={pagar} disabled={saving} className="px-3 py-2 rounded-lg text-xs font-bold text-[#14181f]" style={{ background: "#4f9d69" }}>{saving ? "salvando…" : "Confirmar"}</button><button onClick={() => setConfirma(false)} className="px-3 py-2 rounded-lg text-xs text-slate-400" style={{ border: "1px solid #2c3444" }}>Não</button></div> : <button onClick={() => setConfirma(true)} className="px-4 py-2 rounded-lg text-xs font-bold" style={{ color: "#8fd3a6", border: "1px solid #3b6b4c", background: "#1c2a22" }}>Paguei</button>}
    </div>
    {error && <div className="text-[11px] text-[#f0a89f] mt-1">{error}</div>}
  </div>;
}

function PayList({ installments, today, onPay, onOpen }) {
  const [tudo, setTudo] = useState(false);
  const peso = (x) => (esperaCliente(x.sale) ? 1 : 0);
  const l = installments.filter((x) => x.sale && x.sale.status !== "cancelled" && x.remaining > 0.005).sort((a, b) => peso(a) - peso(b) || String(a.dueDate).localeCompare(String(b.dueDate)));
  const soma = (f) => l.filter(f).reduce((s, x) => s + x.remaining, 0);
  const vencido = soma((x) => !peso(x) && x.dueDate < today), hoje = soma((x) => !peso(x) && x.dueDate === today), frente = soma((x) => peso(x) || x.dueDate > today);
  return <div className="rounded-2xl p-4 mb-5" style={{ background: "#191d25", border: "1px solid #232a36" }}>
    <div className="flex items-center gap-2 mb-3"><Wallet size={16} className="text-[#e0a458]" /><div className="text-base font-semibold text-slate-100">Quem pagar</div></div>
    <div className="grid grid-cols-3 gap-2 mb-3">{[["Vencido", vencido, vencido ? "#e0736a" : "#8b95a6"], ["Hoje", hoje, hoje ? "#e0a458" : "#8b95a6"], ["Mais para frente", frente, "#f8fafc"]].map(([t, v, c]) => <div key={t} className="rounded-xl px-3 py-3 min-w-0" style={{ background: "#10141a", borderTop: `3px solid ${c}` }}><div className="text-[11px] text-slate-500">{t}</div><div className="mono text-base sm:text-xl font-bold truncate" style={{ color: c }}>{money(v)}</div></div>)}</div>
    {l.length === 0 ? <div className="text-sm text-slate-500 py-4 text-center">Nenhuma comissão para pagar.</div> : (tudo ? l : l.slice(0, 8)).map((x) => <PayRow key={`${x.id}-${x.remaining}`} x={x} today={today} onPay={onPay} onOpen={onOpen} />)}
    {l.length > 8 && <button onClick={() => setTudo(!tudo)} className="w-full mt-2 py-2 rounded-lg text-xs text-slate-400" style={{ border: "1px solid #2c3444" }}>{tudo ? "Mostrar menos" : `Ver todas (${l.length})`}</button>}
  </div>;
}

export function AdminCommissionsView({ data, sellers, onBack, onSaveSale, onPay, onCorrectPayment, onCancelSale, onRefresh, loading, commissionAccesses = [], onSaveCommissionAccess, onRelatorio }) {
  const d=useMemo(()=>derive(data),[data]);
  const [draft,setDraft]=useState(null); const [draftKey,setDraftKey]=useState(0); const [showForm,setShowForm]=useState(false); const [editing,setEditing]=useState(null); const [selectedSale,setSelectedSale]=useState(null); const [payInst,setPayInst]=useState(null);
  const [filterSeller,setFilterSeller]=useState("__all"); const [query,setQuery]=useState(""); const [period,setPeriod]=useState("all"); const [customStart,setCustomStart]=useState(""); const [customEnd,setCustomEnd]=useState(""); const [status,setStatus]=useState("__all");
  const [calMonth,setCalMonth]=useState(monthISO()); const [selectedDay,setSelectedDay]=useState(todayISO());
  const today=todayISO(), month=today.slice(0,7), year=today.slice(0,4);
  const paymentsThisMonth=d.payments.filter(p=>p.paidAt?.startsWith(month)).reduce((s,p)=>s+n(p.amount),0);
  const active=d.sales.filter(s=>s.status!=="cancelled");
  const soldMonth=active.filter(s=>s.saleDate?.startsWith(month)).reduce((s,x)=>s+n(x.saleValue),0);
  const soldYear=active.filter(s=>s.saleDate?.startsWith(year)).reduce((s,x)=>s+n(x.saleValue),0);
  const soldAll=active.reduce((s,x)=>s+n(x.saleValue),0);
  const generatedMonth=active.filter(s=>s.saleDate?.startsWith(month)).reduce((s,x)=>s+n(x.commissionValue),0);
  const open=d.installments.filter(x=>x.sale?.status!=="cancelled").reduce((s,x)=>s+x.remaining,0);
  const overdue=d.installments.filter(x=>x.status==="overdue").reduce((s,x)=>s+x.remaining,0);
  const inDays=(days)=>{const end=new Date();end.setHours(12,0,0,0);end.setDate(end.getDate()+days);const e=todayISOFrom(end);return d.installments.filter(x=>x.sale?.status!=="cancelled"&&x.status!=="paid"&&x.dueDate>=today&&x.dueDate<=e).reduce((s,x)=>s+x.remaining,0)};
  function todayISOFrom(dt){return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,"0")}-${String(dt.getDate()).padStart(2,"0")}`}
  const range=useMemo(()=>{if(period==="today")return[today,today];if(period==="week"){const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-6);return[todayISOFrom(d),today]}if(period==="month")return[`${month}-01`,`${month}-31`];if(period==="prevmonth"){const p=addMonths(`${month}-01`,-1).slice(0,7);return[`${p}-01`,`${p}-31`]}if(period==="year")return[`${year}-01-01`,`${year}-12-31`];if(period==="custom")return[customStart||"0000-00-00",customEnd||"9999-99-99"];return["0000-00-00","9999-99-99"]},[period,today,month,year,customStart,customEnd]);
  const filtered=d.sales.filter(s=>{if(filterSeller!=="__all"&&s.seller!==filterSeller)return false;if(query&&!`${s.client} ${s.phone} ${s.seller} ${s.saleDate}`.toLowerCase().includes(query.toLowerCase()))return false;if(s.saleDate<range[0]||s.saleDate>range[1])return false;if(status==="cancelled"&&s.status!=="cancelled")return false;if(status==="open"&&!(s.status!=="cancelled"&&s.open>0))return false;if(status==="paid"&&!(s.status!=="cancelled"&&s.open<=.005))return false;if(status==="overdue"&&!s.installments.some(x=>x.status==="overdue"))return false;if(status==="scheduled"&&!s.installments.some(x=>x.status==="scheduled"||x.status==="receivable"))return false;return true}).sort((a,b)=>String(b.saleDate).localeCompare(String(a.saleDate)));
  const sellerUniverse=useMemo(()=>Array.from(new Set([...(sellers||[]),...d.sales.map(x=>x.seller).filter(Boolean)])).sort((a,b)=>a.localeCompare(b,"pt-BR")),[sellers,d.sales]);
  const ranking=useMemo(()=>sellerUniverse.map(seller=>{const rows=active.filter(x=>x.seller===seller);return{seller,count:rows.length,sold:rows.reduce((a,x)=>a+n(x.saleValue),0),commission:rows.reduce((a,x)=>a+n(x.commissionValue),0),paid:rows.reduce((a,x)=>a+x.paid,0),open:rows.reduce((a,x)=>a+x.open,0)}}).filter(r=>r.count>0).sort((a,b)=>b.sold-a.sold),[sellerUniverse,active]);
  const dayItems=d.installments.filter(x=>x.dueDate===selectedDay);
  const currentSelected=d.sales.find(x=>x.id===selectedSale?.id)||null;
  const edit=(sale)=>{setDraft(null);setDraftKey(k=>k+1);setEditing(sale);setShowForm(true);window.scrollTo({top:0,behavior:"smooth"})};
  return <div>
    <div className="flex items-center justify-between gap-3 flex-wrap mb-5"><div><button onClick={onBack} className="flex items-center gap-1 text-sm text-slate-400 mb-2"><ChevronLeft size={15}/> voltar</button><div className="flex items-center gap-2"><BadgeDollarSign size={22} className="text-[#e0a458]"/><h2 className="text-xl font-semibold">Controle de Comissões</h2></div><div className="text-[11px] text-slate-500 mt-1">Cliente pagou, você paga o vendedor no mesmo dia.</div></div><div className="flex gap-2"><button onClick={onRefresh} className="px-3 py-2 rounded-lg text-xs" style={{border:"1px solid #2c3444"}}>{loading?"atualizando…":"Atualizar"}</button><button onClick={()=>{setEditing(null);setDraft(null);setDraftKey(k=>k+1);setShowForm(true)}} className="px-3 py-2 rounded-lg text-xs font-bold text-[#14181f] flex items-center gap-1" style={{background:"#e0a458"}}><Plus size={13}/> Nova venda</button></div></div>
    <QuickSale onRead={(t)=>{setEditing(null);setDraft(lerFrase(t,sellers));setDraftKey(k=>k+1);setShowForm(true)}}/>
    {showForm&&<SaleForm key={draftKey} sellers={sellers} editing={editing} draft={draft} onSave={onSaveSale} onCancel={()=>{setShowForm(false);setEditing(null);setDraft(null)}}/>}
    <PayList installments={d.installments.map(x=>({...x,sale:d.sales.find(s=>s.id===x.saleId)||x.sale}))} today={today} onPay={onPay} onOpen={(s)=>{setSelectedSale(s);setPayInst(null);setTimeout(()=>document.getElementById("detalhe-venda")?.scrollIntoView({behavior:"smooth",block:"center"}),80)}}/>
    {currentSelected&&<div id="detalhe-venda" className="rounded-2xl p-4 mb-5" style={{background:"#191d25",border:"1px solid #3a465a"}}><div className="flex justify-between"><div><div className="text-sm font-semibold">{currentSelected.client}</div><div className="text-[11px] text-slate-500">{currentSelected.seller} · venda {money(currentSelected.saleValue)} · comissão {money(currentSelected.commissionValue)}</div></div><button onClick={()=>{setSelectedSale(null);setPayInst(null)}}><X size={18} className="text-slate-500"/></button></div><div className="grid grid-cols-1 lg:grid-cols-2 gap-2 mt-3">{currentSelected.installments.map(inst=><div key={inst.id} className="rounded-xl p-3" style={{background:"#10141a",border:"1px solid #2c3444"}}><div className="flex justify-between"><div><div className="text-xs font-semibold">Parcela {inst.number} · {money(inst.amount)}</div><div className="text-[10px] text-slate-500">vence {dateBR(inst.dueDate)} · pago {money(inst.paid)} · saldo {money(inst.remaining)}</div></div><StatusPill status={inst.status}/></div>{inst.status!=="paid"&&inst.status!=="cancelled"&&<button onClick={()=>setPayInst(payInst===inst.id?null:inst.id)} className="mt-2 px-2 py-1.5 rounded-lg text-[10px] font-semibold text-[#14181f]" style={{background:"#4f9d69"}}>Marcar pagamento</button>}{payInst===inst.id&&<PaymentEditor inst={inst} onPay={onPay} onClose={()=>setPayInst(null)}/>} {inst.payments.length>0&&<div className="mt-2 space-y-1">{inst.payments.map(p=><div key={p.id} className="flex justify-between items-center text-[10px] text-slate-500"><span>{dateBR(p.paidAt)} · {money(p.amount)} · {p.method||"—"}</span><button onClick={async()=>{const amount=window.prompt("Valor corrigido:",String(p.amount));if(amount===null)return;const paidAt=window.prompt("Data (AAAA-MM-DD):",p.paidAt);if(paidAt===null)return;const method=window.prompt("Forma de pagamento:",p.method||"");if(method===null)return;await onCorrectPayment({paymentId:p.id,amount:n(amount),paidAt,method,notes:p.notes||""})}} className="text-[#e0a458]">corrigir</button></div>)}</div>}</div>)}</div></div>}
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-3"><SummaryCard label="Vendido no mês" value={money(soldMonth)} accent="#4f9d69"/><SummaryCard label="Vendas no mês" value={String(active.filter(s=>s.saleDate?.startsWith(month)).length)}/><SummaryCard label="Comissões pagas no mês" value={money(paymentsThisMonth)} accent="#4f9d69"/><SummaryCard label="Ainda falta pagar" value={money(open)} accent="#e0a458"/></div>
    <details className="mb-5"><summary className="text-xs text-slate-400 cursor-pointer py-1">Ver mais números</summary><div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-2"><SummaryCard label="Vendido no ano" value={money(soldYear)}/><SummaryCard label="Total histórico vendido" value={money(soldAll)}/><SummaryCard label="Comissões geradas no mês" value={money(generatedMonth)}/><SummaryCard label="Vendas cadastradas" value={String(active.length)}/></div></details>
    <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_.8fr] gap-4 mb-5"><div className="rounded-2xl p-4" style={{background:"#191d25",border:"1px solid #232a36"}}><div className="flex items-center gap-2 mb-3"><TrendingUp size={14} className="text-[#e0a458]"/><div className="text-xs uppercase tracking-wider text-slate-500">Ranking de vendedores</div></div><div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr className="text-left text-slate-600"><th className="pb-2">Vendedor</th><th>Vendas</th><th>Valor vendido</th><th>Comissão</th><th>Pago</th><th>Aberto</th></tr></thead><tbody>{ranking.map((r,i)=><tr key={r.seller} className="border-t" style={{borderColor:"#232a36"}}><td className="py-2 font-semibold text-slate-200">{i+1}. {r.seller}</td><td className="mono">{r.count}</td><td className="mono">{money(r.sold)}</td><td className="mono">{money(r.commission)}</td><td className="mono text-[#4f9d69]">{money(r.paid)}</td><td className="mono text-[#e0a458]">{money(r.open)}</td></tr>)}</tbody></table></div></div><div className="rounded-2xl p-4" style={{background:"#191d25",border:"1px solid #232a36"}}><div className="text-xs uppercase tracking-wider text-slate-500 mb-3">Previsão financeira</div>{[7,15,30,60].map(days=><div key={days} className="flex justify-between py-2 border-b last:border-0" style={{borderColor:"#232a36"}}><span className="text-sm text-slate-400">Próximos {days} dias</span><span className="mono font-semibold text-slate-100">{money(inDays(days))}</span></div>)}</div></div>
    <div className="grid grid-cols-1 xl:grid-cols-[.8fr_1.2fr] gap-4 mb-5"><div className="rounded-2xl p-4" style={{background:"#191d25",border:"1px solid #232a36"}}><div className="flex items-center gap-2 mb-3"><CalendarDays size={14}/><div className="text-xs uppercase tracking-wider text-slate-500">Calendário de comissões</div></div><CommissionCalendar installments={d.installments} month={calMonth} setMonth={setCalMonth} selectedDay={selectedDay} setSelectedDay={setSelectedDay}/>{dayItems.length>0&&<div className="mt-3 space-y-2">{dayItems.map(x=><div key={x.id} className="rounded-lg px-3 py-2 text-xs" style={{background:"#10141a",border:"1px solid #2c3444"}}><div className="flex justify-between"><span className="font-semibold text-slate-200">{x.sale?.seller} · {x.sale?.client}</span><StatusPill status={x.status}/></div><div className="mt-1 text-slate-500">Parcela {x.number} · {money(x.amount)} · saldo {money(x.remaining)}</div></div>)}</div>}</div><div className="rounded-2xl p-4" style={{background:"#191d25",border:"1px solid #232a36"}}><div className="text-xs uppercase tracking-wider text-slate-500 mb-3">Vendas e comissões</div><div className="flex flex-wrap gap-2 mb-3"><select value={filterSeller} onChange={e=>setFilterSeller(e.target.value)} className="rounded-lg px-2 py-2 text-xs" style={{background:"#10141a",border:"1px solid #2c3444"}}><option value="__all">Todos vendedores</option>{sellerUniverse.map(v=><option key={v}>{v}</option>)}</select><select value={period} onChange={e=>setPeriod(e.target.value)} className="rounded-lg px-2 py-2 text-xs" style={{background:"#10141a",border:"1px solid #2c3444"}}><option value="today">Hoje</option><option value="week">Esta semana</option><option value="month">Este mês</option><option value="prevmonth">Mês anterior</option><option value="year">Este ano</option><option value="all">Todo período</option><option value="custom">Período personalizado</option></select><select value={status} onChange={e=>setStatus(e.target.value)} className="rounded-lg px-2 py-2 text-xs" style={{background:"#10141a",border:"1px solid #2c3444"}}><option value="__all">Todos status</option><option value="open">Em aberto</option><option value="paid">Quitadas</option><option value="overdue">Vencidas</option><option value="scheduled">A receber / programadas</option><option value="cancelled">Canceladas</option></select><div className="flex items-center gap-1 rounded-lg px-2" style={{background:"#10141a",border:"1px solid #2c3444"}}><Search size={12} className="text-slate-600"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="cliente, telefone, vendedor" className="bg-transparent text-xs py-2 min-w-[170px]"/></div>{period==="custom"&&<><input type="date" value={customStart} onChange={e=>setCustomStart(e.target.value)} className="rounded-lg px-2 text-xs" style={{background:"#10141a",border:"1px solid #2c3444"}}/><input type="date" value={customEnd} onChange={e=>setCustomEnd(e.target.value)} className="rounded-lg px-2 text-xs" style={{background:"#10141a",border:"1px solid #2c3444"}}/></>}</div><div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">{filtered.length===0?<div className="text-center text-slate-600 py-8 text-sm">Nenhuma venda nesse filtro.</div>:filtered.map(s=><div key={s.id} className="rounded-xl p-3" style={{background:"#14181f",border:"1px solid #2c3444"}}><div className="flex justify-between gap-2"><div><div className="font-semibold text-slate-100">{s.client}</div><div className="text-[11px] text-slate-500">{s.seller} · {dateBR(s.saleDate)} {s.phone?`· ${s.phone}`:""}</div></div><div className="text-right"><div className="mono text-sm text-slate-100">{money(s.saleValue)}</div>{s.status==="cancelled"?<StatusPill status="cancelled"/>:<div className="text-[10px] text-slate-500">comissão {money(s.commissionValue)}</div>}</div></div><div className="flex gap-2 flex-wrap mt-2"><button onClick={()=>setSelectedSale(s)} className="px-2 py-1 rounded text-[10px] text-slate-300" style={{border:"1px solid #2c3444"}}>Detalhes</button><button onClick={()=>edit(s)} className="px-2 py-1 rounded text-[10px] text-slate-300 flex items-center gap-1" style={{border:"1px solid #2c3444"}}><Edit3 size={10}/> Editar</button>{s.status!=="cancelled"&&<button onClick={async()=>{const reason=window.prompt("Motivo do cancelamento (opcional):","");if(reason===null)return;if(window.confirm("Confirmar cancelamento? O histórico e pagamentos já realizados serão preservados."))await onCancelSale(s.id,reason)}} className="px-2 py-1 rounded text-[10px] text-[#e0736a]" style={{border:"1px solid #5b3232"}}>Cancelar</button>}<span className="ml-auto text-[10px] text-slate-500">Pago {money(s.paid)} · aberto {money(s.open)}</span></div></div>)}</div></div></div>
    {onRelatorio && <FechamentosAdmin sellers={sellers} onRelatorio={onRelatorio}/>}
    <CommissionAccessManager sellers={sellers} accesses={commissionAccesses} onSave={onSaveCommissionAccess}/>
    <div className="rounded-2xl p-4" style={{background:"#191d25",border:"1px solid #232a36"}}><div className="flex items-center gap-2 mb-3"><Receipt size={14}/><div className="text-xs uppercase tracking-wider text-slate-500">Histórico de auditoria</div></div><div className="space-y-1 max-h-52 overflow-y-auto">{d.audit.length===0?<div className="text-xs text-slate-600">Nenhuma alteração financeira registrada ainda.</div>:d.audit.slice(0,100).map(ev=><div key={ev.id} className="text-[10px] text-slate-500 border-b py-1.5" style={{borderColor:"#232a36"}}><span className="mono text-slate-400">{new Date(ev.ts).toLocaleString("pt-BR")}</span> · {ev.action} · {ev.entityType} {ev.note?`· ${ev.note}`:""}</div>)}</div></div>
  </div>;
}

const diaMes = (iso) => dateBR(iso).slice(0, 5);
const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

// Fechamento do vendedor em PDF: este mês ou o mês passado. Quem monta e filtra é o servidor.
const MESES_PDF = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
function BotoesFechamento({ onRelatorio, sellerId = "" }) {
  const [indo, setIndo] = useState(""); const [erro, setErro] = useState("");
  const atual = monthISO(), passado = addMonths(atual + "-01", -1).slice(0, 7);
  const baixa = async (mes) => { if (indo) return; setIndo(mes); setErro(""); try { await onRelatorio(mes, sellerId); } catch (e) { setErro(String(e?.message || e)); } finally { setIndo(""); } };
  return <div className="flex flex-wrap items-center gap-2">
    {[passado, atual].map((m) => <button key={m} type="button" disabled={!!indo} onClick={() => baixa(m)} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold disabled:opacity-60" style={{ background: "#2a2418", color: "#e0a458", border: "1px solid #4a3d1f" }}>{indo === m ? <Loader2 size={14} className="animate-spin" /> : <Receipt size={14} />}PDF de {MESES_PDF[Number(m.slice(5)) - 1]}</button>)}
    {erro && <span className="text-xs text-[#f0a89f]">{erro}</span>}
  </div>;
}
function FechamentosAdmin({ sellers, onRelatorio }) {
  const l = (sellers || []).map((v) => (typeof v === "string" ? v : v?.name || "")).filter((v) => v && !/^eliel\b/i.test(v));
  return <div className="rounded-2xl p-4 mb-5" style={{ background: "#191d25", border: "1px solid #232a36" }}>
    <div className="flex items-center gap-2 mb-1"><Receipt size={14} className="text-[#e0a458]" /><div className="text-xs uppercase tracking-wider text-slate-500">Fechamento do mês por vendedor (PDF)</div></div>
    <div className="text-[11px] text-slate-500 mb-3">Mensagens, pedidos de site, vendas, conversão, comissão de cada venda, o que falta receber e os clientes em andamento. Cada vendedor vê o mesmo PDF, só o dele, no portal de Comissões.</div>
    {l.length === 0 ? <div className="text-xs text-slate-600">Cadastre um vendedor para gerar o fechamento.</div> : <div className="space-y-2">{l.map((v) => <div key={v} className="flex flex-wrap items-center justify-between gap-2 border-t pt-2" style={{ borderColor: "#232a36" }}><div className="text-sm font-semibold text-slate-100">{v}</div><BotoesFechamento onRelatorio={onRelatorio} sellerId={v} /></div>)}</div>}
  </div>;
}
function Bloco({ titulo, children }) {
  return <section className="rounded-2xl p-4 min-w-0" style={{ background: "#191d25", border: "1px solid #232a36" }}><h3 className="text-base font-semibold text-slate-100 mb-1">{titulo}</h3>{children}</section>;
}
function VerMais({ total, limite, tudo, setTudo }) {
  return total > limite ? <button onClick={() => setTudo(!tudo)} className="w-full mt-2 py-3 rounded-lg text-sm text-slate-300" style={{ border: "1px solid #2c3444" }}>{tudo ? "Mostrar menos" : `Ver todos (${total})`}</button> : null;
}

// O que dizer ao vendedor sobre uma comissão que ainda não foi paga.
function situacao(x, today) {
  if (esperaCliente(x.sale)) return ["Aguardando o cliente pagar", "#7aa2c9"];
  if (x.dueDate < today) return [`Atrasada desde ${diaMes(x.dueDate)}`, "#e0736a"];
  if (x.dueDate === today) return [x.sale?.clientePagou ? "Cliente pagou, você recebe hoje" : "Você recebe hoje", "#e0a458"];
  return [`Você recebe em ${diaMes(x.dueDate)}`, "#8fd3a6"];
}

function ClienteDoVendedor({ s, today }) {
  const a = s.andamento, abertas = s.installments.filter((x) => x.remaining > 0.005).map((x) => ({ ...x, sale: s }));
  const varias = s.installments.length > 1;
  return <div className="border-t py-3.5" style={{ borderColor: "#232a36" }}>
    <div className="flex items-start justify-between gap-3"><div className="text-base font-semibold text-slate-100 min-w-0 break-words">{s.client}</div><div className="mono text-base font-bold text-slate-100 shrink-0">{money(abertas.length ? s.open : s.commissionValue)}</div></div>
    {a && <div className="mt-2">
      <div className="flex gap-1" role="img" aria-label={`${a.feitas} de ${a.total} etapas prontas`}>{Array.from({ length: a.total }, (_, i) => <span key={i} className="h-1.5 flex-1 rounded-full" style={{ background: i < a.feitas ? "#4f9d69" : i === a.feitas ? "#e0a458" : "#2c3444" }} />)}</div>
      <div className="text-sm text-slate-300 mt-2">{a.pausado ? "Pausado em" : "Etapa:"} <b className="text-slate-100">{a.etapa}</b> <span className="text-slate-400">· {a.feitas} de {a.total}{a.entregue ? " · entregue" : a.prazo ? ` · entrega prevista ${diaMes(a.prazo)}` : ""}</span></div>
    </div>}
    <div className="mt-1.5 space-y-1">{abertas.length === 0 ? <div className="text-sm font-semibold" style={{ color: "#8fd3a6" }}>Comissão recebida</div> : abertas.map((x) => { const [t, c] = situacao(x, today); return <div key={x.id} className="text-sm font-semibold flex justify-between gap-3" style={{ color: c }}><span>{varias ? `${x.number}ª parte: ` : ""}{t}</span>{varias && <span className="mono text-slate-300 shrink-0">{money(x.remaining)}</span>}</div>; })}</div>
  </div>;
}

// Quanto vendeu (pela data da venda) e quanto recebeu de comissão (pela data do pagamento) em cada mês.
function MesAMes({ vendas, pagos, cliente, today }) {
  const atual = today.slice(0, 7);
  const anos = [...new Set([atual, ...vendas.map((s) => String(s.saleDate || "")), ...pagos.map((p) => String(p.paidAt || ""))].map((x) => x.slice(0, 4)).filter((x) => /^\d{4}$/.test(x)))].sort().reverse();
  const [ano, setAno] = useState(atual.slice(0, 4)); const [aberto, setAberto] = useState(""); const [tudo, setTudo] = useState(false);
  const meses = Array.from({ length: 12 }, (_, i) => `${ano}-${String(i + 1).padStart(2, "0")}`).map((m) => {
    const v = vendas.filter((s) => s.saleDate?.startsWith(m)), p = pagos.filter((x) => x.paidAt?.startsWith(m));
    return { m, nome: MESES[Number(m.slice(5)) - 1], v, p, vendeu: v.reduce((t, s) => t + n(s.saleValue), 0), recebeu: p.reduce((t, x) => t + n(x.amount), 0) };
  });
  const vendeu = meses.reduce((t, x) => t + x.vendeu, 0), recebeu = meses.reduce((t, x) => t + x.recebeu, 0), maior = Math.max(1, ...meses.map((x) => Math.max(x.vendeu, x.recebeu)));
  const lista = meses.filter((x) => x.v.length || x.p.length || x.m === atual).reverse();
  return <Bloco titulo="Mês a mês">
    {anos.length > 1 && <div className="flex gap-2 flex-wrap mt-2">{anos.map((a) => <button key={a} onClick={() => { setAno(a); setAberto(""); }} aria-pressed={a === ano} className="px-4 py-2 rounded-lg text-sm font-semibold" style={{ background: a === ano ? "#e0a458" : "transparent", color: a === ano ? "#14181f" : "#c3cad6", border: "1px solid #2c3444" }}>{a}</button>)}</div>}
    <div className="grid grid-cols-2 gap-3 mt-3">{[["Vendi em " + ano, vendeu, "#e0a458"], ["Recebi em " + ano, recebeu, "#4f9d69"]].map(([t, v, c]) => <div key={t} className="min-w-0"><div className="text-sm text-slate-400 flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: c }} />{t}</div><div className="mono text-lg font-bold text-slate-50">{money(v)}</div></div>)}</div>
    <div className="flex items-end gap-1 mt-3 mb-2" style={{ height: 96 }} aria-hidden="true">{meses.map((x) => <div key={x.m} className="flex-1 h-full flex flex-col justify-end min-w-0" title={`${x.nome}: vendeu ${money(x.vendeu)}, recebeu ${money(x.recebeu)}`}><div className="flex items-end justify-center gap-px">{[[x.vendeu, "#e0a458"], [x.recebeu, "#4f9d69"]].map(([v, c], i) => <span key={i} className="flex-1 rounded-t-sm" style={{ maxWidth: 12, height: v ? Math.max(4, v / maior * 72) : 2, background: v ? c : "#2c3444" }} />)}</div><div className="text-[11px] text-center mt-1" style={{ color: x.m === atual ? "#f8fafc" : "#8b95a6" }}>{x.nome[0]}</div></div>)}</div>
    {lista.length === 0 && <div className="text-sm text-slate-400 py-3">Nada em {ano}.</div>}
    {(tudo ? lista : lista.slice(0, 4)).map((x) => <div key={x.m} className="border-t" style={{ borderColor: "#232a36" }}>
      <button onClick={() => setAberto(aberto === x.m ? "" : x.m)} aria-expanded={aberto === x.m} className="w-full text-left py-3">
        <div className="flex justify-between gap-3"><span className="text-sm font-semibold text-slate-100">{x.nome}{x.m === atual ? " (este mês)" : ""}</span><span className="text-sm text-slate-400 shrink-0">{x.v.length} {x.v.length === 1 ? "venda" : "vendas"} {aberto === x.m ? "▴" : "▾"}</span></div>
        <div className="grid grid-cols-2 gap-3 mt-1 text-sm text-slate-400"><span>Vendi <b className="mono block" style={{ color: "#e0a458" }}>{money(x.vendeu)}</b></span><span>Recebi <b className="mono block" style={{ color: "#8fd3a6" }}>{money(x.recebeu)}</b></span></div>
      </button>
      {aberto === x.m && <div className="rounded-lg px-3 py-2 mb-3 text-sm space-y-1.5" style={{ background: "#10141a" }}>
        {x.v.map((s) => <div key={s.id} className="flex justify-between gap-3"><span className="text-slate-300 min-w-0 break-words">Vendi: {s.client}</span><span className="mono shrink-0 text-slate-200">{money(s.saleValue)}</span></div>)}
        {x.p.map((p) => <div key={p.id} className="flex justify-between gap-3"><span className="text-slate-300 min-w-0 break-words">Recebi: {cliente(p)}</span><span className="mono shrink-0" style={{ color: "#8fd3a6" }}>{money(p.amount)}</span></div>)}
        {!x.v.length && !x.p.length && <div className="text-slate-400">Ainda sem vendas neste mês.</div>}
      </div>}
    </div>)}
    <VerMais total={lista.length} limite={4} tudo={tudo} setTudo={setTudo} />
  </Bloco>;
}

export function SellerCommissionsView({ data, onBack, loading, onRefresh, backLabel = "voltar ao estado", portal = false, onRelatorio }) {
  const d = useMemo(() => derive(data), [data]);
  const [tudo, setTudo] = useState(false); const [todosPagos, setTodosPagos] = useState(false);
  const today = todayISO();
  // Voltou para a tela: busca de novo, para a etapa estar sempre atual.
  const atualiza = React.useRef(onRefresh); atualiza.current = onRefresh;
  useEffect(() => { let ult = Date.now(); const f = () => { if (document.visibilityState === "visible" && Date.now() - ult > 30000) { ult = Date.now(); atualiza.current?.(); } }; document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, []);

  const ativas = d.sales.filter((s) => s.status !== "cancelled");
  const saleById = Object.fromEntries(d.sales.map((s) => [s.id, s]));
  const abertas = d.installments.filter((x) => x.sale && x.sale.status !== "cancelled" && x.remaining > 0.005).sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));
  const soma = (l) => l.reduce((t, x) => t + x.remaining, 0);
  const aReceber = soma(abertas), atrasado = soma(abertas.filter((x) => !esperaCliente(x.sale) && x.dueDate < today));
  const recebido = d.payments.reduce((t, x) => t + n(x.amount), 0);
  const futuras = abertas.filter((x) => x.dueDate >= today), prox = futuras.find((x) => !esperaCliente(x.sale)) || futuras[0];

  const peso = (s) => { const l = s.installments.filter((x) => x.remaining > 0.005); if (!l.length) return 3; if (esperaCliente(s)) return 2; return l.some((x) => x.dueDate <= today) ? 0 : 1; };
  const data1 = (s) => s.installments.find((x) => x.remaining > 0.005)?.dueDate || s.andamento?.prazo || "9999";
  const clientes = ativas.filter((s) => s.open > 0.005 || (s.andamento && s.andamento.feitas < s.andamento.total)).sort((a, b) => peso(a) - peso(b) || String(data1(a)).localeCompare(String(data1(b))));

  const instSale = Object.fromEntries(d.installments.map((x) => [x.id, x.saleId]));
  const pagos = [...d.payments].sort((a, b) => String(b.paidAt).localeCompare(String(a.paidAt)));
  const cartoes = [
    ["A receber", money(aReceber), atrasado > 0 ? `${money(atrasado)} em atraso` : "", "#e0a458", atrasado > 0 ? "#e0736a" : "#8b95a6"],
    ["Próximo pagamento", prox ? money(prox.remaining) : "—", prox ? (prox.dueDate === today && !esperaCliente(prox.sale) ? "hoje" : `${esperaCliente(prox.sale) ? "previsto para" : "dia"} ${diaMes(prox.dueDate)}`) : "sem data marcada", "#7aa2c9", "#8b95a6"],
    ["Já recebi", money(recebido), "", "#4f9d69", "#8b95a6"],
  ];
  return <div>
    <div className="flex items-center justify-between gap-3 mb-4"><div>{!portal && <button onClick={onBack} className="flex items-center gap-1 text-sm text-slate-400 mb-2"><ChevronLeft size={15} /> {backLabel}</button>}<div className="flex items-center gap-2"><Wallet size={21} className="text-[#e0a458]" /><h2 className="text-xl font-semibold">Minhas comissões</h2></div></div><button onClick={onRefresh} className="px-4 py-2.5 rounded-lg text-sm shrink-0" style={{ border: "1px solid #2c3444" }}>{loading ? "Atualizando…" : "Atualizar"}</button></div>
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">{cartoes.map(([t, v, sub, c, cs], i) => <div key={t} className={`rounded-2xl px-4 py-3.5 min-w-0 ${i === 0 ? "col-span-2 md:col-span-1" : ""}`} style={{ background: "#191d25", border: "1px solid #232a36", borderTop: `3px solid ${c}` }}><div className="text-sm text-slate-400">{t}</div><div className={`mono font-bold text-slate-50 mt-0.5 ${i === 0 ? "text-2xl" : "text-lg sm:text-2xl"}`}>{v}</div>{sub && <div className="text-sm mt-0.5" style={{ color: cs }}>{sub}</div>}</div>)}</div>
    {onRelatorio && <div className="mb-4"><Bloco titulo="Fechamento do mês em PDF"><div className="text-sm text-slate-400 mb-3">Suas mensagens, pedidos de site, vendas, conversão e a comissão de cada venda.</div><BotoesFechamento onRelatorio={onRelatorio} /></Bloco></div>}
    <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_.75fr] gap-4 items-start">
      <Bloco titulo="Meus clientes">{clientes.length === 0 ? <div className="text-sm text-slate-400 py-6 text-center">{ativas.length ? "Nenhum cliente em andamento agora." : "Suas vendas vão aparecer aqui."}</div> : (tudo ? clientes : clientes.slice(0, 6)).map((s) => <ClienteDoVendedor key={s.id} s={s} today={today} />)}<VerMais total={clientes.length} limite={6} tudo={tudo} setTudo={setTudo} /></Bloco>
      <div className="grid gap-4 min-w-0">
        <MesAMes vendas={ativas} pagos={pagos} cliente={(p) => saleById[p.saleId || instSale[p.installmentId]]?.client || "Cliente"} today={today} />
        <Bloco titulo="O que já recebi">{pagos.length === 0 ? <div className="text-sm text-slate-400 py-4">Nenhum pagamento registrado ainda.</div> : (todosPagos ? pagos : pagos.slice(0, 5)).map((p) => <div key={p.id} className="flex items-center justify-between gap-3 border-t py-3" style={{ borderColor: "#232a36" }}><div className="min-w-0"><div className="text-sm font-semibold text-slate-100 break-words">{saleById[p.saleId || instSale[p.installmentId]]?.client || "Cliente"}</div><div className="text-sm text-slate-400">{dateBR(p.paidAt)}{p.method ? ` · ${p.method}` : ""}</div></div><div className="mono text-sm font-bold shrink-0" style={{ color: "#8fd3a6" }}>{money(p.amount)}</div></div>)}<VerMais total={pagos.length} limite={5} tudo={todosPagos} setTudo={setTodosPagos} /></Bloco>
      </div>
    </div>
  </div>;
}
