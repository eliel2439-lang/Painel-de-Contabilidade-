// Comissões que chegam do Gestão 360 (projetos). Só mexe nas vendas com id "g360_...".
// A assinatura usa a senha do banco, que os dois sistemas já têm no servidor.
import { createHmac, timingSafeEqual } from "node:crypto";

export function segredoG360(url) {
  let base = "";
  try { base = decodeURIComponent(new URL(String(url || "")).password); } catch (_) {}
  return base ? createHmac("sha256", base).update("g360-comissao-v1").digest() : null;
}
export function assinaturaG360(url, ts, texto) {
  const s = segredoG360(url);
  return s ? createHmac("sha256", s).update(`${ts}.${texto}`).digest("hex") : "";
}
export function assinaturaValida(url, ts, texto, sig) {
  if (!(Math.abs(Date.now() - Number(ts)) < 5 * 60 * 1000)) return false;
  const a = Buffer.from(assinaturaG360(url, ts, texto)), b = Buffer.from(String(sig || ""));
  return a.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}
const rx = /^\d{4}-\d{2}-\d{2}$/;
const cents = (v) => Math.max(0, Math.round((Number(v) || 0) * 100));
const reais = (c) => Math.round(c) / 100;
const chave = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

export function achaVendedor(lista, nome) {
  const k = chave(nome); if (!k) return null;
  const ativos = (lista || []).filter((s) => s && s.active !== false);
  const igual = ativos.find((s) => chave(s.name) === k); if (igual) return igual;
  const p = k.split(/\s+/)[0], iguais = ativos.filter((s) => chave(s.name).split(/\s+/)[0] === p);
  return iguais.length === 1 ? iguais[0] : null;
}

// Decide o que gravar para um projeto. Devolve { gravar:{sale,installments,remover}|null, resposta }.
export function planoVenda({ item, vendedor, atual, vendas, agora }) {
  const id = "g360_" + String(item.id || "").replace(/[^\w-]/g, "").slice(0, 80);
  const { sale: old, installments = [], payments = [] } = atual || {};
  if (item.cancelar) {
    if (!old || old.status === "cancelled") return { gravar: null, resposta: { ok: true, estado: "cancelada" } };
    const sale = { ...old, status: "cancelled", cancelledAt: agora, cancelReason: "Gestão 360: " + String(item.motivo || "projeto alterado").slice(0, 200), updatedAt: agora, version: (Number(old.version) || 0) + 1 };
    return { gravar: { sale, installments: [], remover: [], acao: "sale_cancelled" }, resposta: { ok: true, estado: "cancelada", paga: payments.length > 0 } };
  }
  if (!vendedor) return { gravar: null, resposta: { ok: false, erro: `Vendedor "${String(item.seller || "").slice(0, 60)}" não está cadastrado no painel.` } };
  const valor = cents(item.saleValue), taxa = Math.max(0, Math.min(100, Number(item.rate) || 0)), total = Math.round(valor * taxa / 100);
  const datas = (Array.isArray(item.datas) ? item.datas : []).filter((d) => rx.test(d)).slice(0, 24);
  const cliente = String(item.client || "").trim().slice(0, 500);
  if (!cliente || !rx.test(item.saleDate) || valor <= 0 || total <= 0 || !datas.length) return { gravar: null, resposta: { ok: false, erro: "Faltam cliente, valor, data ou comissão." } };
  if (!old) {
    const dia = Date.parse(item.saleDate + "T12:00:00Z");
    const dup = (vendas || []).find((v) => v && !String(v.id).startsWith("g360_") && v.status !== "cancelled" && v.sellerId === vendedor.id && chave(v.client) === chave(cliente) && Math.abs(Date.parse(v.saleDate + "T12:00:00Z") - dia) <= 45 * 864e5);
    if (dup) return { gravar: null, resposta: { ok: true, estado: "ja-lancada", aviso: "Essa venda já estava lançada na mão no painel." } };
  } else if (old.status === "cancelled" && !String(old.cancelReason || "").startsWith("Gestão 360")) {
    return { gravar: null, resposta: { ok: true, estado: "cancelada", aviso: "Essa comissão foi cancelada no painel." } };
  }
  const base = Math.floor(total / datas.length);
  const partes = datas.map((dueDate, i) => ({ id: `${id}_p${i + 1}`, number: i + 1, amount: reais(i === 0 ? total - base * (datas.length - 1) : base), dueDate }));
  const mudouValor = payments.length > 0 && (old.sellerId !== vendedor.id || cents(old.commissionValue) !== total || cents(old.saleValue) !== valor || installments.length !== partes.length);
  if (mudouValor) return { gravar: null, resposta: { ok: false, erro: "Essa comissão já tem pagamento no painel. Mude valor ou vendedor por lá." } };
  const pagas = new Set(payments.map((p) => p.installmentId));
  const novas = partes.map((p) => {
    const a = installments.find((x) => x.number === p.number);
    return { ...p, id: a?.id || p.id, saleId: id, sellerId: vendedor.id, amount: a && pagas.has(a.id) ? a.amount : p.amount, dueDate: a && pagas.has(a.id) ? a.dueDate : p.dueDate, createdAt: a?.createdAt || agora, updatedAt: agora };
  });
  const sale = {
    ...(old || {}), id, sellerId: vendedor.id, sellerName: vendedor.name, client: cliente, phone: String(item.phone || "").slice(0, 100),
    saleDate: item.saleDate, saleValue: reais(valor), commissionType: "percent", commissionRate: taxa, commissionManual: false, commissionValue: reais(total),
    notes: old?.notes || "", forma: String(item.forma || "").slice(0, 60), origem: "g360", clientePagou: item.clientePagou === true,
    status: "active", createdAt: old?.createdAt || agora, updatedAt: agora, version: (Number(old?.version) || 0) + 1,
  };
  delete sale.cancelledAt; delete sale.cancelReason;
  const ids = new Set(novas.map((x) => x.id));
  return { gravar: { sale, installments: novas, remover: installments.filter((x) => !ids.has(x.id)).map((x) => x.id), acao: old ? "sale_updated" : "sale_created" }, resposta: { ok: true, estado: "lancada", comissao: reais(total), datas } };
}
