// Fechamento do vendedor (portal de Comissões): conversão do mês, vendas com a comissão de cada uma,
// o que falta receber e os clientes em andamento. Só desenha; os números chegam prontos e já filtrados pelo vendedor.
import { W, MX, LW, C, T, pagina, mini, tabela, caixa, novoDoc } from "./relatorio-pdf.js";
import { nomeMes } from "./rel-base.js";

const r$ = (v) => "R$ " + (Math.round((Number(v) || 0) * 100) / 100).toLocaleString("pt-BR", { minimumFractionDigits: Number(v) % 1 ? 2 : 0, maximumFractionDigits: 2 });
const mil = (v) => (Number(v) || 0).toLocaleString("pt-BR"), br = (iso) => (/^\d{4}-\d\d-\d\d$/.test(iso || "") ? iso.slice(8) + "/" + iso.slice(5, 7) : "–");
const pc = (a, b) => { if (!b || a > b) return "–"; const p = (a * 100) / b; return (p && p < 10 ? p.toFixed(p < 1 ? 2 : 1).replace(".", ",") : Math.round(p)) + "%"; };
const M1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export async function pdfVendedor(R) {
  const mes = M1(nomeMes(R.mes + "-01")) + " de " + R.mes.slice(0, 4), { d, fim } = novoDoc("Fechamento do vendedor · " + R.nome + " · " + mes);
  const rod = "ES Soluções Digitais · Fechamento do vendedor · " + R.nome + " · " + mes + " · gerado em " + br(R.hoje) + "/" + R.hoje.slice(0, 4);
  const P = R.prosp, t = R.tot, m = R.media; let n = 0;
  // ---- 1 conversão
  let y = pagina(d, ++n, "Fechamento de " + mes.toLowerCase(), R.nome + (R.parcial ? " · mês em andamento, números até " + br(R.hoje) : ""), rod);
  const cw = (LW - 3 * 18) / 4, cards = [
    [P ? mil(P.env) : "–", "mensagens enviadas"],
    [P ? mil(P.ped) : "–", P ? "pediram o site · " + pc(P.ped, P.env) + " das mensagens" : "pedidos de site"],
    [String(t.vendas), "vendas fechadas" + (P && P.ped ? " · " + pc(t.vendas, P.ped) + " dos pedidos" : "")],
    [r$(t.comissao), "comissão do mês · vendido " + r$(t.valor)]];
  cards.forEach(([v, l], i) => mini(d, MX + i * (cw + 18), y, cw, 150, v, l, i === 3 ? "#e8f6ec" : C.fundo, i === 3 ? C.bom : C.navy, 40));
  y += 178; T(d, "Sua conversão, comparada com a média da equipe", MX, y, { f: "b", s: 23, c: C.navy }); y += 40;
  const cmp = (a, b, maior = true) => (a == null || b == null ? "" : Math.abs(a - b) <= Math.abs(b) * 0.1 ? { pilula: "na média", cor: C.cz } : (a > b) === maior ? { pilula: "acima da média", cor: C.bom } : { pilula: "abaixo da média", cor: C.am });
  const tx = (o) => (o ? { ped: o.env ? o.ped / o.env : null, fec: o.vendas != null && o.ped && o.vendas <= o.ped ? o.vendas / o.ped : null, v1k: o.vendas != null && o.env ? (o.vendas * 1000) / o.env : null, tic: o.vendas ? o.valor / o.vendas : null } : {});
  const eu = tx(P ? { ...P, vendas: t.vendas, valor: t.valor } : null), eq = tx(m), f = { p: (v) => (v == null ? "–" : pc(v * 1000, 1000)), n: (v) => (v == null ? "–" : v.toFixed(1).replace(".", ",")), r: (v) => (v == null ? "–" : r$(Math.round(v))) };
  if (!P) eu.tic = t.vendas ? t.valor / t.vendas : null;
  y = tabela(d, MX, y, LW, [{ t: "Taxa", w: 0.44, b: 1 }, { t: "Você", w: 0.16, b: 1 }, { t: "Média da equipe", w: 0.18 }, { t: "", w: 0.22 }], [
    { c: ["Pedido de site (de quem recebeu mensagem)", f.p(eu.ped), f.p(eq.ped), cmp(eu.ped, eq.ped)] },
    { c: ["Fechamento (de quem pediu o site)", f.p(eu.fec), f.p(eq.fec), cmp(eu.fec, eq.fec)] },
    { c: ["Vendas a cada 1.000 mensagens", f.n(eu.v1k), f.n(eq.v1k), cmp(eu.v1k, eq.v1k)] },
    { c: ["Ticket médio", f.r(eu.tic), f.r(eq.tic), cmp(eu.tic, eq.tic)] }], { fs: 20, rh: 44 });
  T(d, (P ? "" : "As mensagens e os pedidos de site deste mês não estão registrados no painel. ") + "A média é a dos vendedores, sem nomes. O fechamento fica em branco quando há mais vendas do que pedidos de site lançados. Com poucas vendas no mês, as taxas mudam muito de um mês para o outro.", MX, y + 14, { s: 15, c: C.tx2, w: LW, h: 44 });
  // ---- 2 vendas do mês
  const POR = 11, V = R.vendas, blocos = V.length ? Array.from({ length: Math.ceil(V.length / POR) }, (_, i) => V.slice(i * POR, i * POR + POR)) : [[]];
  blocos.forEach((b, i) => {
    y = pagina(d, ++n, "Vendas do mês e comissão de cada uma", t.vendas + (t.vendas === 1 ? " venda" : " vendas") + " · vendido " + r$(t.valor) + " · comissão " + r$(t.comissao) + (blocos.length > 1 ? " · parte " + (i + 1) + " de " + blocos.length : ""), rod);
    if (!b.length) { caixa(d, MX, y, LW, 110, C.fundo); T(d, "Nenhuma venda lançada em " + mes.toLowerCase() + ".", MX + 28, y + 40, { s: 24, c: C.tx2 }); return; }
    const linhas = b.map((v) => ({ c: [br(v.data), v.cliente, r$(v.valor), v.pct ? String(v.pct).replace(".", ",") + "%" : "–", r$(v.comissao), v.falta <= 0.005 ? { pilula: "paga", cor: C.bom } : v.espera ? { pilula: "quando o cliente pagar", cor: C.am } : v.atraso ? { pilula: "a receber · venceu " + br(v.venc), cor: C.ruim } : { pilula: "a receber" + (v.venc ? " · " + br(v.venc) : ""), cor: C.az }] }));
    if (i === blocos.length - 1) linhas.push({ c: ["", "Total do mês", r$(t.valor), "", r$(t.comissao), ""] });
    tabela(d, MX, y, LW, [{ t: "Data", w: 0.09 }, { t: "Cliente", w: 0.34, b: 1 }, { t: "Valor", w: 0.13 }, { t: "%", w: 0.08 }, { t: "Comissão", w: 0.13, b: 1 }, { t: "Situação", w: 0.23 }], linhas, { fs: 19, rh: 40 });
  });
  // ---- 3 a receber e clientes em andamento
  y = pagina(d, ++n, "Comissão a receber e clientes em andamento", "Tudo o que está em aberto hoje, de qualquer mês", rod);
  const c3 = (LW - 2 * 18) / 3;
  mini(d, MX, y, c3, 118, r$(t.pagoMes), "recebido em " + mes.toLowerCase(), "#e8f6ec", C.bom, 36);
  mini(d, MX + c3 + 18, y, c3, 118, r$(R.aberto.total), "ainda a receber", C.fundo, C.navy, 36);
  mini(d, MX + 2 * (c3 + 18), y, c3, 118, r$(R.aberto.atraso), "vencido", R.aberto.atraso > 0 ? "#fdeeee" : C.fundo, R.aberto.atraso > 0 ? C.ruim : C.navy, 36);
  y += 146;
  const A = R.andamento.slice(0, 8);
  if (!A.length) T(d, "Nenhum cliente em andamento agora.", MX, y, { s: 21, c: C.tx2 });
  else tabela(d, MX, y, LW, [{ t: "Cliente", w: 0.32, b: 1 }, { t: "Etapa do projeto", w: 0.24 }, { t: "Prazo", w: 0.1 }, { t: "A receber", w: 0.13 }, { t: "Situação", w: 0.21 }],
    A.map((a) => ({ c: [a.cliente, a.etapa || "–", br(a.prazo), a.falta > 0.005 ? r$(a.falta) : "–", a.pausado ? { pilula: "pausado", cor: C.cz } : a.espera ? { pilula: "aguardando o cliente pagar", cor: C.am } : a.atraso ? { pilula: "comissão vencida", cor: C.ruim } : { pilula: "em andamento", cor: C.az }] })), { fs: 19, rh: 40 });
  if (R.andamento.length > A.length) T(d, "Mais " + (R.andamento.length - A.length) + " em andamento: veja todos no portal de Comissões.", MX, 650, { s: 15, c: C.tx2 });
  d.end(); return fim;
}
