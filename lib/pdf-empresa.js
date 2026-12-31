// Relatório da Empresa (8h, grupo Financeiro): resumo, vendas, produção, recebimento, contas a pagar e dinheiro.
import { MX, LW, C, T, larg, caixa, novoDoc, S, SC, AZC, sit, mil, rs, rs2, pl, nomeMes, fit, meio, dir, escura, pag, barra, frase, chapa, resolver, vazio, quadros } from "./rel-base.js";
import { PARTE_VENDA, META_RECEBER, uteisDoMes } from "./metas.js";
import { ddmm, porExtenso, diaMais } from "./relatorio-dados.js";

const some = (l, f = (x) => x.v) => Math.round(l.reduce((a, x) => a + (Number(f(x)) || 0), 0) * 100) / 100;
const junta = (l) => { const g = new Map(); for (const x of l) { const o = g.get(x.n) || { n: x.n, v: 0, dias: 0 }; o.v += x.v; o.dias = Math.max(o.dias, x.dias || 0); g.set(x.n, o); } return [...g.values()].sort((a, b) => b.v - a.v); };
const nomes = (l, n = 3) => (l.length > n ? l.slice(0, n).join(", ") + " e mais " + (l.length - n) : l.join(", ").replace(/, ([^,]*)$/, " e $1"));
const COL = [["Contrato", ["reuniao", "contrato"]], ["Formulário", ["formulario"]], ["Site", ["site1", "reformulacao"]], ["Aprovação", ["aprovacao"]], ["No ar", ["noar"]], ["Google", ["google", "instagram"]], ["Entrega", ["entrega"]], ["Pagamento", ["pagamento"]]];

export async function pdfEmpresa(R, prosp, junto) {
  const E = R.empresa, hoje = R.hoje, { d, fim } = junto || novoDoc("Relatório da Empresa"), rod = "ES Soluções Digitais · Relatório da Empresa · " + ddmm(hoje) + "/" + hoje.slice(0, 4);
  const w3 = (LW - 36) / 3, M = R.mes, mes = nomeMes(E.m), Mes = mes[0].toUpperCase() + mes.slice(1);
  const P = R.projetos.lista.map((p) => ({ ...p, s: p.pausado || p.entregue ? "sem" : p.atraso ? "ruim" : p.parado >= 5 ? "quase" : "ok" }));
  const abertos = P.filter((p) => !p.entregue), atras = P.filter((p) => p.s === "ruim"), parad = P.filter((p) => p.s === "quase"), pausa = P.filter((p) => p.pausado && !p.entregue), anda = P.filter((p) => p.s === "ok"), aprov = P.filter((p) => p.k === "aprovacao" && !p.pausado && !p.entregue);
  const venc = some(E.vencidas), devem = junta(E.vencidas), pg15 = E.pagar.filter((x) => x.d <= E.f15), tVenc = some(pg15.filter((x) => x.d < hoje)), tp = some(pg15), entra = some(E.entrar), df = entra - tp;
  const uteis = uteisDoMes(E.m), passou = uteis.filter((x) => x <= E.ate && x < hoje).length || 0, faltam = uteis.length - passou, vendido = E.vendido, meta = E.meta, alvo = meta ? meta * passou / uteis.length : 0;
  const stV = meta ? (passou ? sit(vendido, alvo) : "sem") : "sem";

  // ---- 1 resumo
  escura(d, "ES SOLUÇÕES DIGITAIS · RELATÓRIO DA EMPRESA", "Bom dia, Eliel", porExtenso(hoje)[0].toUpperCase() + porExtenso(hoje).slice(1));
  const tw = (LW - 56) / 5, qv = some(E.vendedores, (x) => x.q), lp = R.receber;
  [["Prospecção", prosp ? mil(prosp.env) : "sem dado", prosp ? "de " + mil(prosp.meta) + " mensagens " + prosp.quando : "o Painel não respondeu", prosp ? sit(prosp.env, prosp.meta) : "sem"],
    ["Vendas", rs(vendido), pl(qv, "venda", "vendas") + (meta ? ". Meta: " + rs(meta) : " em " + mes), stV],
    ["Produção", String(atras.length), (atras.length === 1 ? "atrasado" : "atrasados") + ". " + pl(anda.length, "andando", "andando") + (parad.length ? ", " + pl(parad.length, "parado", "parados") : ""), atras.length ? "ruim" : parad.length ? "quase" : "ok"],
    ["Recebimento", rs(venc), venc ? "vencidos, de " + pl(devem.length, "cliente", "clientes") : "vencidos. Ninguém devendo", venc ? "ruim" : "ok"],
    ["Dinheiro", rs(M.sobrou), (M.sobrou < 0 ? "faltou em " : "sobrou em ") + mes.slice(0, 3) + ". Em " + nomeMes(M.antes.m).slice(0, 3) + ": " + rs(M.antes.sobrou), M.sobrou < 0 ? "ruim" : M.sobrou >= M.antes.sobrou ? "ok" : "quase"]]
    .forEach(([t, v, l, s], i) => { const x = MX + i * (tw + 14); caixa(d, x, 152, tw, 204, S[s], 18); T(d, t, x + 20, 164, { f: "b", s: 22, c: "#fff" }); fit(d, v, x + 20, 194, tw - 34, v.length < 4 ? 70 : 44, { c: "#fff" }); T(d, l, x + 20, 280, { f: "m", s: 18, c: "#fff", w: tw - 32, h: 72 }); });
  chapa(d, MX, 368, LW, 56); T(d, "Ontem, " + ddmm(diaMais(hoje, -1)), MX + 20, 381, { f: "b", s: 22, c: AZC });
  const on = R.ontem, vo = E.vendeuOntem || [], eo = E.entregouOntem || [];
  [["Entrou", rs(on.entrou), 196, 200], ["Saiu", rs(on.saiu), 416, 180], ["Vendeu", vo.length ? vo.length + " · " + rs(some(vo)) : "nada", 616, 240], ["Entregou", eo.length ? nomes(eo, 1) : "nada", 876, 280]].forEach(([a, b, x, w]) => { T(d, a, MX + x, 383, { s: 20, c: "#c9d8ee" }); const k = larg(d, a, "r", 20) + 10; fit(d, b, MX + x + k, 381, w - k, 22, { c: "#fff" }); });
  const L = [];
  for (const p of atras.slice(0, 2)) L.push([(p.com === "cliente" ? "Cobrar " : "Terminar ") + p.cliente + ": " + p.etapa, "atrasado há " + pl(p.atraso, "dia", "dias"), "ruim"]);
  for (const p of P.filter((p) => p.s !== "sem" && !p.atraso && p.dias != null && p.dias <= 2).slice(0, 2)) L.push(["Entregar " + p.cliente + (p.dias === 0 ? " hoje" : p.dias === 1 ? " amanhã" : " em 2 dias"), "falta " + p.etapa + " · com " + (p.com === "cliente" ? "o cliente" : "você"), "ruim"]);
  if (aprov.length) { const pr = aprov.filter((p) => p.due).map((p) => p.due).sort()[0]; L.push([aprov.length === 1 ? "Pedir a aprovação de " + aprov[0].cliente : "Pedir a aprovação de " + aprov.length + " sites", (aprov.length > 1 ? nomes(aprov.map((p) => p.cliente)) : "") + (pr ? (aprov.length > 1 ? " · " : "") + "entrega em " + ddmm(pr) : ""), "quase"]); }
  if (devem.length) L.push(["Cobrar " + nomes(devem.map((x) => x.n), 2) + ": " + rs(venc), devem.slice(0, 3).map((x) => rs(x.v) + " há " + x.dias + "d").join(" · "), "ruim"]);
  if (tVenc) { const g = junta(pg15.filter((x) => x.d < hoje)); L.push(["Pagar " + nomes(g.map((x) => x.n), 2) + ": " + rs(tVenc), "já venceu. Se já pagou, escreva no grupo", "ruim"]); }
  for (const p of parad.filter((p) => p.k !== "aprovacao").slice(0, 1)) L.push(["Mexer no " + p.cliente + ": " + p.etapa, "parado há " + p.parado + " dias", "quase"]);
  T(d, "RESOLVER HOJE", MX, 438, { f: "b", s: 19, c: AZC }); resolver(d, L, 468);

  let n = 2;
  // ---- 2 fazer hoje (cronograma de cada cliente)
  const FZ = R.fazer;
  if (FZ) {
    const meus = [...FZ.atrasado, ...FZ.hoje], esp = FZ.espera, stF = FZ.atrasado.length ? "ruim" : meus.length ? "quase" : "ok", lw = 690, rx = MX + lw + 18, rw = LW - lw - 18, dd = (q) => pl(q, "dia", "dias");
    pag(d, n++, "Fazer hoje", "O que é seu hoje, pelo cronograma de cada cliente", stF, meus.length ? pl(meus.length, "tarefa", "tarefas") : "Nada para hoje", rod);
    T(d, "PARA VOCÊ FAZER", MX, 128, { f: "b", s: 15, c: C.tx2 }); T(d, "ESPERANDO O CLIENTE", rx, 128, { f: "b", s: 15, c: C.tx2 });
    if (!meus.length) vazio(d, MX, 154, lw, 90, "Nada para fazer hoje.");
    const cab = meus.length > 8 ? 7 : 8, cabE = esp.length > 8 ? 7 : 8;
    meus.slice(0, cab).forEach((x, i) => { const y = 154 + i * 55, st = x.atraso ? "ruim" : "quase"; caixa(d, MX, y, lw, 49, x.atraso ? SC.ruim : C.fundo, 12); d.rect(MX, y + 7, 8, 35).fill(S[st]);
      fit(d, x.tarefa, MX + 24, y + 3, 440, 20, { c: C.navy }); fit(d, x.cliente + (x.entrega ? " · entrega " + ddmm(x.entrega) : ""), MX + 24, y + 27, 440, 15, { f: "r", c: C.tx2, min: 13 });
      caixa(d, MX + lw - 206, y + 8, 194, 33, S[st], 16); meio(d, x.atraso ? "atrasado " + dd(x.atraso) : "hoje", MX + lw - 202, y + 12, 186, 17, { c: "#fff" }); });
    if (meus.length > cab) { const y = 154 + cab * 55; caixa(d, MX, y, lw, 49, SC.sem, 12); fit(d, "e mais " + (meus.length - cab) + ": " + nomes(meus.slice(cab).map((x) => x.cliente), 4), MX + 24, y + 13, lw - 48, 19, { f: "m", c: C.tx2 }); }
    if (!esp.length) vazio(d, rx, 154, rw, 90, "Nenhum cliente segurando projeto.");
    esp.slice(0, cabE).forEach((x, i) => { const y = 154 + i * 55, st = x.dias >= 3 ? "ruim" : x.dias ? "quase" : "sem"; caixa(d, rx, y, rw, 49, SC[st], 12);
      fit(d, x.cliente, rx + 18, y + 3, rw - 150, 20, { c: C.navy }); fit(d, "falta " + x.oQue, rx + 18, y + 27, rw - 150, 15, { f: "r", c: C.tx2, min: 13 }); dir(d, x.dias ? "há " + dd(x.dias) : "desde hoje", rx + rw - 136, y + 13, 120, 19, { c: S[st] }); });
    if (esp.length > cabE) { const y = 154 + cabE * 55; caixa(d, rx, y, rw, 49, SC.sem, 12); fit(d, "e mais " + (esp.length - cabE), rx + 18, y + 13, rw - 36, 19, { f: "m", c: C.tx2 }); }
    const a1 = FZ.atrasado[0], pe = esp.find((x) => x.dias >= 1);
    frase(d, a1 ? "Começar por " + a1.cliente + ", atrasado há " + dd(a1.atraso) + ". Terminou? Escreva no grupo: fiz o site do " + a1.cliente + "." : meus.length ? "Terminou uma? Escreva no grupo, por exemplo: fiz o site do " + meus[0].cliente + "." : pe ? "Cobrar " + pe.cliente + ": falta " + pe.oQue + ", há " + dd(pe.dias) + "." : FZ.amanha.length ? "Amanhã: " + nomes(FZ.amanha.map((x) => x.cliente)) + "." : "Sem tarefa marcada para hoje nem para amanhã.", stF);
  }
  // ---- vendas
  const prox = E.metasProx.map((x) => nomeMes(x.m)[0].toUpperCase() + nomeMes(x.m).slice(1) + ": " + rs(x.v)).join(". ");
  pag(d, n++, "Vendas de " + mes, meta ? (faltam ? "Contando hoje, " + (faltam === 1 ? "falta 1 dia útil" : "faltam " + faltam + " dias úteis") : "Mês fechado") : "Este mês não tem meta de vendas gravada", stV, "", rod);
  caixa(d, MX, 136, LW, 176, SC[stV], 20); T(d, rs(vendido), MX + 28, 146, { f: "b", s: 70, c: S[stV] }); T(d, meta ? "vendidos de " + rs(meta) : "vendidos em " + pl(qv, "venda", "vendas"), MX + 44 + larg(d, rs(vendido), "b", 70), 190, { f: "m", s: 28, c: C.navy });
  if (meta) { barra(d, MX + 28, 250, LW - 56, 30, vendido / meta, S[stV], "#fff"); if (passou && faltam) { const mk = MX + 28 + (LW - 56) * passou / uteis.length; d.rect(mk - 2, 242, 4, 62).fill(C.navy); const t = "hoje deveria estar aqui"; if (mk - MX > 260) dir(d, t, mk - 216, 284, 208, 17, { c: C.navy }); else T(d, t, mk + 10, 284, { f: "b", s: 17, c: C.navy }); } }
  else T(d, prox ? "Próximas metas. " + prox + "." : "", MX + 28, 262, { f: "m", s: 22, c: C.tx2 });
  const falta = Math.max(0, meta - vendido), ritmo = passou ? vendido / passou * uteis.length : null;
  (meta ? [[falta ? rs(falta) : "Meta batida", falta ? "falta para a meta" : "passou " + rs(vendido - meta), C.fundo], [falta && faltam ? rs(falta / faltam) : "-", "para vender por dia útil", C.fundo], [ritmo == null ? "ainda é cedo" : rs(ritmo), "fecha o mês nesse ritmo", ritmo == null ? S.sem : S[sit(ritmo, meta)]]]
    : [[String(qv), "vendas no mês", C.fundo], [qv ? rs(vendido / qv) : "-", "valor médio por venda", C.fundo], [rs(E.recebido), "já recebido dessas vendas", C.fundo]])
    .forEach(([v, l, c], i) => { const x = MX + i * (w3 + 18), br = c !== C.fundo; caixa(d, x, 322, w3, 116, c, 18); fit(d, v, x + 24, 332, w3 - 44, 44, { c: br ? "#fff" : C.navy }); T(d, l, x + 24, 394, { s: 21, c: br ? "#fff" : C.tx2 }); });
  const eq = [...Object.keys(PARTE_VENDA).map((k) => E.vendedores.find((v) => v.n === k) || { n: k, q: 0, v: 0 }), ...E.vendedores.filter((v) => !(v.n in PARTE_VENDA))].slice(0, 5), passo = eq.length > 4 ? 30 : 38, topo = Math.max(1, ...eq.map((q) => q.v));
  eq.forEach((q, i) => { const y = 448 + i * passo, m = !meta ? 0 : E.qtdMeta ? (E.qtdMeta[q.n] || 0) * (q.n === "Eliel" ? 599 : 699) : meta * (PARTE_VENDA[q.n] || 0), z = m && passou ? sit(q.v, m * passou / uteis.length) : "sem", cor = m ? S[z] : C.az; fit(d, q.n, MX + 8, y, 150, 23, { c: C.navy }); barra(d, MX + 170, y + 6, 520, 22, m ? q.v / m : q.v / topo, cor, "#e6ebf1"); if (m && passou && faltam) d.rect(MX + 170 + 520 * passou / uteis.length - 1, y + 2, 3, 30).fill(C.navy); T(d, rs(q.v), MX + 712, y, { f: "b", s: 23, c: cor }); if (m) T(d, "de " + rs(m), MX + 844, y + 2, { s: 20, c: C.tx2 }); T(d, pl(q.q, "venda", "vendas"), MX + 1030, y + 2, { s: 20, c: C.tx2 }); });
  const sites = falta && faltam ? Math.ceil(falta / faltam / 599 * 10) / 10 : 0;
  frase(d, meta ? (falta ? (sites <= 1 ? "Vender 1 site por dia útil até o fim do mês fecha a meta. " : "Faltam " + Math.ceil(falta / 599) + " sites de R$ 599 para a meta, em " + pl(faltam, "dia útil", "dias úteis") + ". ") : "Meta do mês batida. ") + prox : qv ? "Quem mais vendeu: " + [...E.vendedores][0].n + ", com " + rs(E.vendedores[0].v) + "." : "Nenhuma venda lançada neste mês.", stV, meta ? "META" : "LEITURA");

  // ---- 3 produção, visão geral
  const stP = atras.length ? "ruim" : parad.length ? "quase" : "ok";
  pag(d, n++, "Produção: visão geral", "Todos os projetos abertos e a etapa de cada um", stP, "", rod);
  [[abertos.length, abertos.length === 1 ? "projeto aberto" : "projetos abertos", "sem"], [anda.length, "em andamento", "ok"], [parad.length, parad.length === 1 ? "parado 5+ dias" : "parados 5+ dias", parad.length ? "quase" : "ok"], [atras.length, atras.length === 1 ? "atrasado" : "atrasados", atras.length ? "ruim" : "ok"]].forEach(([v, l, s], i) => { const w = (LW - 54) / 4, x = MX + i * (w + 18); caixa(d, x, 134, w, 116, S[s], 18); T(d, String(v), x + 22, 140, { f: "b", s: 70, c: "#fff" }); const k = larg(d, String(v), "b", 70); fit(d, l, x + 34 + k, 178, w - k - 46, 21, { c: "#fff" }); });
  T(d, "EM QUE ETAPA CADA UM ESTÁ", MX, 268, { f: "b", s: 17, c: C.tx2 }); const ew = (LW - 56) / 8;
  COL.forEach(([t, ks], k) => { const x = MX + k * (ew + 8), l = P.filter((p) => ks.includes(p.k)); caixa(d, x, 298, ew, 224, C.fundo, 14); caixa(d, x, 298, ew, 44, l.length ? C.navy : "#cfd7e1", 14); meio(d, t, x + 4, 308, ew - 8, 18, { c: l.length ? "#fff" : "#5b6675" }); const cab = l.length > 3 ? 2 : 3; l.slice(0, cab).forEach((p, q) => { const y = 350 + q * 57; caixa(d, x + 6, y, ew - 12, 52, S[p.s], 10); meio(d, p.cliente, x + 11, y + 4, ew - 22, 18, { min: 14, c: "#fff" }); meio(d, p.pausado ? "pausado" : p.entregue ? "falta pagar" : p.atraso ? "atraso " + p.atraso + "d" : p.parado >= 5 ? "parado " + p.parado + "d" : p.due ? "entrega " + ddmm(p.due) : "sem prazo", x + 9, y + 28, ew - 18, 15, { f: "m", min: 12, c: "#fff" }); }); if (l.length > cab) meio(d, "e mais " + (l.length - cab), x + 6, 478, ew - 12, 18, { c: C.navy }); });
  const vivos = P.filter((p) => p.s !== "sem");
  [["Com você", vivos.filter((p) => p.com !== "cliente")], ["Com o cliente", vivos.filter((p) => p.com === "cliente")]].forEach(([t, l], i) => { const w = (LW - 18) / 2, x = MX + i * (w + 18); caixa(d, x, 534, w, 60, i ? SC.sem : "#eaf2fd", 14); T(d, t + ": " + l.length, x + 20, 548, { f: "b", s: 24, c: C.navy }); dir(d, l.length ? nomes(l.map((p) => p.cliente), 4) : "nenhum", x + 230, 551, w - 250, 20, { f: "m", c: C.tx2 }); });
  frase(d, atras.length ? "Primeiro " + atras[0].cliente + ", atrasado há " + pl(atras[0].atraso, "dia", "dias") + "." + (parad.length ? " Depois " + nomes(parad.map((p) => p.cliente), 2) + ", sem mexer." : "") : parad.length ? "Mexer em " + nomes(parad.map((p) => p.cliente)) + ", parado" + (parad.length > 1 ? "s" : "") + " há 5 dias ou mais." : aprov.length ? "Pedir a aprovação de " + nomes(aprov.map((p) => p.cliente)) + "." : abertos.length ? "Tudo no prazo." : "Nenhum projeto aberto.", stP);

  // ---- 4 produção, um por um
  const ord = { ruim: 0, quase: 1, ok: 2, sem: 3 }, PL = [...P].sort((a, b) => ord[a.s] - ord[b.s] || (a.entregue - b.entregue) || (b.atraso - a.atraso) || ((a.dias ?? 999) - (b.dias ?? 999))), cX = [24, 236, 456, 606, 738, 884], paginas = Math.max(1, Math.ceil(PL.length / 8));
  for (let g = 0; g < paginas; g++) {
    pag(d, n++, "Produção: projeto por projeto" + (paginas > 1 ? " (" + (g + 1) + " de " + paginas + ")" : ""), "Primeiro os atrasados, depois os parados, depois o que entrega antes", stP, "", rod);
    ["CLIENTE", "ANDAMENTO", "FALTA", "ESTÁ COM", "SEM MEXER", "PRAZO DE ENTREGA"].forEach((t, i) => T(d, t, MX + cX[i], 128, { f: "b", s: 15, c: C.tx2 }));
    if (!PL.length) vazio(d, MX, 154, LW, 90, "Nenhum projeto aberto agora.");
    PL.slice(g * 8, g * 8 + 8).forEach((p, i) => { const y = 154 + i * 55, bw = Math.min(21, (196 - 4 * p.total) / p.total);
      caixa(d, MX, y, LW, 49, C.fundo, 12); d.rect(MX, y + 7, 8, 35).fill(S[p.s]); fit(d, p.cliente, MX + cX[0], y + 9, 200, 22, { c: C.navy });
      for (let k = 0; k < p.total; k++) d.roundedRect(MX + cX[1] + k * (bw + 4), y + 16, bw, 17, 4).fill(k < p.feitas ? C.az : k === p.feitas ? S[p.s] : "#d5dce5");
      fit(d, p.etapa, MX + cX[2], y + 10, 142, 21, { f: "m" }); caixa(d, MX + cX[3], y + 8, 104, 33, p.com === "cliente" ? S.sem : C.az, 16); meio(d, p.com === "cliente" ? "Cliente" : "Você", MX + cX[3], y + 12, 104, 17, { c: "#fff" });
      T(d, p.parado === 0 ? "hoje" : pl(p.parado, "dia", "dias"), MX + cX[4], y + 10, { f: p.parado >= 5 ? "b" : "r", s: 21, c: p.parado >= 5 ? S.quase : C.navy }); T(d, p.due ? ddmm(p.due) : "-", MX + cX[5], y + 9, { f: "b", s: 23, c: C.navy });
      const [t, c] = p.pausado ? ["pausado", "sem"] : p.entregue ? ["entregue, falta pagar", "sem"] : p.atraso ? ["atrasado " + pl(p.atraso, "dia", "dias"), "ruim"] : p.dias == null ? ["sem prazo", "sem"] : p.dias === 0 ? ["entrega hoje", "ruim"] : [(p.dias === 1 ? "falta 1 dia" : "faltam " + p.dias + " dias"), p.dias <= 3 ? "quase" : "ok"];
      caixa(d, MX + cX[5] + 78, y + 8, 192, 33, S[c], 16); meio(d, t, MX + cX[5] + 82, y + 12, 184, 17, { c: "#fff" }); });
    const pt = vivos.filter((p) => !p.atraso && p.dias != null).sort((a, b) => a.dias - b.dias)[0];
    frase(d, atras.length ? nomes(atras.map((p) => p.cliente)) + (atras.length > 1 ? " estão atrasados." : " está atrasado.") + (pt ? " Próxima entrega: " + pt.cliente + ", " + ddmm(pt.due) + "." : "") : pt ? "Próxima entrega: " + pt.cliente + ", em " + ddmm(pt.due) + ". Falta: " + pt.etapa + "." : "Nenhuma entrega com prazo marcado.", stP, atras.length ? "O QUE FAZER" : "PRÓXIMA");
  }

  // ---- 5 recebimento
  const stR = venc ? "ruim" : "ok", pr = vendido ? E.recebido / vendido : null, sr = pr == null ? "sem" : sit(pr, META_RECEBER);
  pag(d, n++, "Recebimento", "Quanto do que vendi já entrou e quem está devendo", stR, venc ? rs(venc) + " vencidos" : "Ninguém devendo", rod);
  caixa(d, MX, 136, 380, 452, SC[sr], 20); T(d, "Recebido do que vendi", MX + 26, 152, { f: "b", s: 23, c: C.navy }); fit(d, pr == null ? "sem venda" : Math.round(100 * pr) + "%", MX + 26, 186, 330, 116, { c: S[sr] }); barra(d, MX + 26, 356, 328, 26, pr || 0, S[sr], "#fff"); d.rect(MX + 26 + 328 * META_RECEBER - 2, 348, 4, 42).fill(C.navy); T(d, "meta: " + Math.round(META_RECEBER * 100) + "% no mês", MX + 26, 400, { f: "m", s: 22, c: C.navy });
  T(d, pr == null ? "Ainda não tem venda lançada em " + mes + "." : rs(E.recebido) + " de " + rs(vendido) + " vendidos em " + mes + "." + (pr < META_RECEBER ? " Faltam " + rs(META_RECEBER * vendido - E.recebido) + " para bater." : ""), MX + 26, 440, { s: 20, c: C.tx2, w: 330, h: 110 });
  const rx = MX + 400, rw = LW - 400, lst = (y, t, tot, s, l, nada) => { caixa(d, rx, y, rw, 194, SC[s], 20); T(d, t, rx + 26, y + 14, { f: "b", s: 24, c: C.navy }); dir(d, tot, rx + 400, y + 12, rw - 426, 28, { c: S[s] }); if (!l.length) return void T(d, nada, rx + 26, y + 70, { f: "m", s: 22, c: S[s] }); const ver = l.length > 3 ? 2 : 3; l.slice(0, ver).forEach(([a, b, v], i) => { const yy = y + 60 + i * 44; d.rect(rx + 26, yy - 4, rw - 52, 1).fill("#d9dfe7"); fit(d, a, rx + 26, yy + 4, 290, 23); fit(d, b, rx + 330, yy + 6, 230, 20, { f: "r", c: C.tx2 }); dir(d, v, rx + 560, yy + 4, rw - 586, 23); }); if (l.length > 3) T(d, "e mais " + (l.length - 2) + ": " + rs(some(l.slice(2), (x) => x[3])), rx + 26, y + 152, { f: "m", s: 20, c: C.tx2 }); };
  lst(136, "Venceu e não pagou", rs(venc), venc ? "ruim" : "ok", E.vencidas.map((x) => [x.n, ddmm(x.d) + ", há " + pl(x.dias, "dia", "dias"), rs(x.v), x.v]), "Ninguém devendo.");
  lst(338, "A receber até " + ddmm(E.f15), rs(entra), "ok", E.entrar.map((x) => [x.n, ddmm(x.d) + (x.det ? ", " + x.det : ""), rs(x.v), x.v]), "Nada marcado para entrar.");
  caixa(d, rx, 540, rw, 48, SC.sem, 14); T(d, "Site pronto e não pagou", rx + 26, 547, { f: "b", s: 23, c: C.navy }); dir(d, E.prontoSemPagar.length ? nomes(E.prontoSemPagar.map((x) => x.n)) : "nenhum", rx + 330, 550, rw - 356, 20, { f: "m", c: C.tx2 });
  frase(d, venc ? "Cobrar " + nomes(devem.map((x) => x.n)) + ". Se já pagou, escreva no grupo: " + devem[0].n + " pagou." : E.entrar.length ? "Próximo a entrar: " + E.entrar[0].n + ", " + rs(E.entrar[0].v) + " em " + ddmm(E.entrar[0].d) + "." : "Nada vencido e nada marcado para entrar nos próximos 15 dias.", stR);

  // ---- 6 contas a pagar
  const d3 = diaMais(hoje, 2), d7 = diaMais(hoje, 6), faixa = (a, b) => some(E.pagar.filter((x) => x.d >= a && x.d <= b)), v3 = faixa(hoje, d3), v7 = faixa(diaMais(d3, 1), d7), v15 = faixa(diaMais(d7, 1), E.f15);
  pag(d, n++, "O que tenho para pagar", "De " + ddmm(hoje) + " a " + ddmm(E.f15) + ", conta por conta", tVenc ? "ruim" : "quase", "", rod);
  { const w = (LW - 56) / 5; [["Já venceu", tVenc, tVenc ? "pagar ou dar baixa" : "nada atrasado", tVenc ? "ruim" : "ok"], ["Até 3 dias", v3, "até " + ddmm(d3), v3 ? "ruim" : "ok"], ["Até 7 dias", v7, "de " + ddmm(diaMais(d3, 1)) + " a " + ddmm(d7), v7 ? "quase" : "ok"], ["Até 15 dias", v15, "de " + ddmm(diaMais(d7, 1)) + " a " + ddmm(E.f15), v15 ? "quase" : "ok"], [df < -0.5 ? "Vai faltar" : "Cobre e sobra", Math.abs(df), "entram " + rs(entra), df < -0.5 ? "ruim" : "ok"]].forEach(([t, v, l, s], i) => { const x = MX + i * (w + 14); caixa(d, x, 128, w, 120, S[s], 18); T(d, t, x + 20, 134, { f: "b", s: 20, c: "#fff" }); fit(d, v ? rs(v) : i === 4 ? "R$ 0" : "Nada", x + 20, 156, w - 36, 40, { c: "#fff" }); fit(d, l, x + 20, 212, w - 34, 18, { f: "m", min: 14, c: "#fff" }); }); }
  const cP = [20, 128, 390, 790]; ["VENCE", "PARA QUEM", "O QUE É", "COMO DEU O VALOR"].forEach((t, k) => T(d, t, MX + cP[k], 258, { f: "b", s: 15, c: C.tx2 })); dir(d, "VALOR", MX, 258, LW - 24, 15, { min: 15, c: C.tx2 });
  const esp = E.esperando, cabem = esp.length ? 5 : 6, vis = pg15.length > cabem ? pg15.slice(0, cabem - 1) : pg15, resto = pg15.slice(vis.length);
  if (!pg15.length) vazio(d, MX, 280, LW, 80, "Nada para pagar até " + ddmm(E.f15) + ".");
  vis.forEach((x, i) => { const y = 280 + i * 43, at = x.d < hoje; caixa(d, MX, y, LW, 39, at ? SC.ruim : x.espera ? SC.quase : C.fundo, 11); T(d, ddmm(x.d), MX + cP[0], y + 5, { f: "b", s: 21, c: at ? S.ruim : C.navy }); fit(d, x.n, MX + cP[1], y + 5, 250, 21, { c: C.navy }); fit(d, x.det, MX + cP[2], y + 6, 385, 20, { f: "r" }); fit(d, at ? "já venceu" : x.conta, MX + cP[3], y + 6, 200, 20, { f: "r", c: at ? S.ruim : C.tx2 }); dir(d, rs2(x.v), MX + 1000, y + 4, LW - 1024, 23, { c: at ? S.ruim : C.navy }); });
  if (resto.length) { const y = 280 + vis.length * 43; caixa(d, MX, y, LW, 39, SC.sem, 11); fit(d, "e mais " + resto.length + ": " + nomes(resto.map((x) => x.n + (x.com ? " (" + x.det.replace("Comissão: ", "") + ")" : "")), 4), MX + 20, y + 6, 930, 20, { f: "m", c: C.tx2 }); dir(d, rs2(some(resto)), MX + 1000, y + 4, LW - 1024, 23, { c: C.navy }); }
  if (esp.length) { caixa(d, MX, 498, LW, 42, SC.sem, 12); T(d, "Esperando o cliente", MX + 18, 505, { f: "b", s: 20, c: S.sem }); fit(d, esp.slice(0, 4).map((x) => x.n + ", se " + x.det + " pagar").join(" · "), MX + 240, 507, 740, 18, { f: "r", c: C.tx2 }); dir(d, rs(some(esp)), MX + 1000, 504, LW - 1018, 21, { c: S.sem }); }
  const mp = nomeMes(E.mP), ini = E.mP + "-01" > hoje ? E.mP + "-01" : hoje, mm = E.pagar.filter((x) => x.d.slice(0, 7) === E.mP), fx = (a, b) => some(mm.filter((x) => +x.d.slice(8) >= a && +x.d.slice(8) <= b));
  caixa(d, MX, 547, LW, 52, C.navy, 14); T(d, mp[0].toUpperCase() + mp.slice(1) + " inteiro", MX + 20, 558, { f: "b", s: 23, c: "#fff" }); [["dia 1 a 10", fx(1, 10)], ["11 a 20", fx(11, 20)], ["21 em diante", fx(21, 31)]].forEach(([a, b], i) => { const x = MX + [250, 500, 710][i]; T(d, a, x, 561, { s: 19, c: "#c9d8ee" }); T(d, b ? rs(b) : "nada", x + larg(d, a, "r", 19) + 10, 559, { f: "b", s: 21, c: "#fff" }); }); dir(d, "Total " + rs(some(mm)), MX + 930, 556, LW - 950, 25, { c: "#ffd27a" });
  const p1 = pg15.find((x) => x.d >= hoje);
  frase(d, tVenc ? "Pagar " + rs(tVenc) + " que já venceu, ou escrever no grupo que já pagou." : p1 ? "Separar " + rs(tp) + " até " + ddmm(pg15[pg15.length - 1].d) + "." + (pg15.some((x) => x.espera) ? " As linhas amarelas só se pagam se o cliente pagar." : "") : "Nenhuma conta com data nos próximos 15 dias.", tVenc ? "ruim" : "quase", "O QUE FAZER", 610);

  for (let k = 0; k < resto.length; k += 9) {
    pag(d, n++, "O que tenho para pagar (continuação)", "As outras contas até " + ddmm(E.f15), tVenc ? "ruim" : "quase", "", rod); ["VENCE", "PARA QUEM", "O QUE É", "COMO DEU O VALOR"].forEach((t, i) => T(d, t, MX + cP[i], 134, { f: "b", s: 15, c: C.tx2 }));
    resto.slice(k, k + 9).forEach((x, i) => { const y = 158 + i * 48, at = x.d < hoje; caixa(d, MX, y, LW, 43, at ? SC.ruim : x.espera ? SC.quase : C.fundo, 11); T(d, ddmm(x.d), MX + cP[0], y + 7, { f: "b", s: 21, c: at ? S.ruim : C.navy }); fit(d, x.n, MX + cP[1], y + 7, 250, 21, { c: C.navy }); fit(d, x.det, MX + cP[2], y + 8, 385, 20, { f: "r" }); fit(d, at ? "já venceu" : x.conta, MX + cP[3], y + 8, 200, 20, { f: "r", c: at ? S.ruim : C.tx2 }); dir(d, rs2(x.v), MX + 1000, y + 6, LW - 1024, 23, { c: at ? S.ruim : C.navy }); });
    frase(d, "Total até " + ddmm(E.f15) + ": " + rs(tp) + ", contando as duas páginas.", tVenc ? "ruim" : "quase", "TOTAL", 610);
  }

  // ---- 7 dinheiro
  pag(d, n++, "Dinheiro da empresa", "Como está " + mes + " e se o que entra cobre o que sai", df < -0.5 ? "ruim" : "ok", "", rod);
  T(d, Mes.toUpperCase() + (M.fecha ? ", MÊS FECHADO" : ", ATÉ HOJE"), MX, 130, { f: "b", s: 16, c: C.tx2 });
  [[rs(M.entrou), "entrou", "ok"], [rs(M.saiu), "saiu", "ruim"], [rs(M.sobrou), M.sobrou < 0 ? "faltou" : "sobrou", M.sobrou < 0 ? "ruim" : "ok"]].forEach(([v, l, s], i) => { const x = MX + i * (w3 + 18); caixa(d, x, 156, w3, 112, S[s], 18); fit(d, v, x + 24, 160, w3 - 44, 48, { c: "#fff" }); T(d, l, x + 24, 226, { f: "m", s: 21, c: "#fff" }); if (i === 2) dir(d, "mês anterior: " + rs(M.antes.sobrou), x + 120, 227, w3 - 144, 18, { f: "m", c: "#fff" }); });
  const hw = (LW - 18) / 2; caixa(d, MX, 284, hw, 306, C.fundo, 20); T(d, "Onde gastei em " + mes, MX + 24, 296, { f: "b", s: 24, c: C.navy });
  const gs = M.gastos.length > 4 ? [...M.gastos.slice(0, 3), { n: "Outros", v: some(M.gastos.slice(3)) }] : M.gastos, mx = Math.max(1, ...gs.map((g) => g.v));
  gs.forEach((g, i) => { const y = 340 + i * 60; fit(d, g.n, MX + 24, y, 330, 21, { f: "m", c: C.navy }); dir(d, rs(g.v), MX + 360, y, hw - 384, 22, { c: C.navy }); barra(d, MX + 24, y + 32, hw - 48, 14, g.v / mx, C.az); }); if (!gs.length) T(d, "Nenhum gasto pago neste mês.", MX + 24, 350, { f: "m", s: 21, c: C.tx2 });
  { const x = MX + hw + 18, wv = hw - 48, st = df < -0.5 ? "ruim" : "ok"; caixa(d, x, 284, hw, 306, SC[st], 20); T(d, "Próximos 15 dias", x + 24, 296, { f: "b", s: 24, c: C.navy }); [["ATÉ", 0], ["ENTRA", 130], ["SAI", 270], ["DIFERENÇA", 410]].forEach(([t, k]) => T(d, t, x + 24 + k, 336, { f: "b", s: 15, c: C.tx2 }));
    [["3 dias", d3], ["7 dias", d7], ["15 dias", E.f15]].forEach(([t, f], i) => { const y = 360 + i * 52, a = some(E.entrar.filter((q) => q.d <= f)), b = some(E.pagar.filter((q) => q.d <= f)); d.rect(x + 24, y, wv, 1).fill("#d5d9df"); T(d, t, x + 24, y + 11, { f: "b", s: 22, c: C.navy }); T(d, rs(a), x + 154, y + 11, { f: "b", s: 22, c: a ? S.ok : C.tx2 }); T(d, rs(b), x + 294, y + 11, { f: "b", s: 22, c: b ? S.ruim : C.tx2 }); T(d, rs(a - b), x + 434, y + 11, { f: "b", s: 22, c: a - b < -0.5 ? S.ruim : a - b > 0.5 ? S.ok : C.tx2 }); });
    const f1 = Math.ceil(-df / 599), f2 = Math.ceil(-df / 349.5); T(d, df < -0.5 ? "Para cobrir: " + pl(f1, "venda sua", "vendas suas") + " de R$ 599, ou " + pl(f2, "venda", "vendas") + " de vendedor de R$ 699 (fica metade)." : "O que entra cobre o que sai. O saldo do banco não entra nesta conta.", x + 24, 526, { f: "b", s: 18, c: C.navy, w: wv, h: 56 }); }
  frase(d, df < -0.5 ? "Faltam " + rs(-df) + " até " + ddmm(E.f15) + "." + (venc ? " Cobrar os " + rs(venc) + " vencidos e receber venda nova." : " Fechar e receber venda nova.") : "Sobram " + rs(df) + " até " + ddmm(E.f15) + ", se todos pagarem no dia.", df < -0.5 ? "ruim" : "ok");
  if (!junto) d.end(); return fim;
}
