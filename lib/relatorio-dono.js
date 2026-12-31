// PDF diário do dono (grupo Financeiro): financeiro e projetos juntos. Recebe os números prontos do Gestão 360 e só desenha.
import { W, H, MX, LW, C, T, larg, cabe, caixa, pilula, pagina, concl, mini, hbar, tabela, novoDoc } from "./relatorio-pdf.js";
import { ddmm, porExtenso, diaSem } from "./relatorio-dados.js";

const MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const nomeMes = (m) => MES[Number(m.slice(5, 7)) - 1];
const rs = (v) => (v < 0 ? "-\u00a0" : "") + "R$\u00a0" + Math.abs(Number(v) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const cur = (v) => (v < 0 ? "-\u00a0" : "") + "R$\u00a0" + Math.round(Math.abs(Number(v) || 0)).toLocaleString("pt-BR");
const dias = (n) => n + (n === 1 ? " dia" : " dias");
const VERDE = "#0b9d4f", VERM = "#d64545";

function capa(d, marca, titulo, sub) {
  d.addPage({ size: [W, H], margin: 0 });
  const g = d.linearGradient(0, 0, W, H); g.stop(0, "#081429").stop(0.6, "#0f2c5c").stop(1, "#1b4f9c");
  d.rect(0, 0, W, H).fill(g);
  T(d, marca.toUpperCase(), 56, 34, { f: "m", s: 17, c: "#8fc0ff" });
  T(d, titulo, 56, 54, { f: "b", s: 46, c: C.brc });
  T(d, sub, 56, 118, { s: 22, c: "#c9d8ee" });
}
function quadros(d, y, itens) {
  const gap = 18, w = (LW - gap * (itens.length - 1)) / itens.length;
  itens.forEach((it, i) => {
    const x = MX + i * (w + gap);
    d.save().roundedRect(x, y, w, 122, 16).fillOpacity(it.cor ? 0.28 : 0.11).fill(it.cor || C.brc).restore();
    let s = 42; while (s > 24 && larg(d, it.v, "b", s) > w - 36) s -= 2;
    T(d, it.v, x + 20, y + 14 + (42 - s) / 2, { f: "b", s, c: C.brc });
    T(d, it.l, x + 20, y + 78, { s: 19, c: "#dbe6f5", w: w - 34, h: 30 });
  });
}
function lista(d, y, itens, passo = 70) {
  itens.forEach((it, i) => {
    const yy = y + i * passo, cor = it.k === "ruim" ? "#ff7b72" : it.k === "bom" ? "#5fdc8f" : "#ffc35c";
    d.save().roundedRect(MX, yy, LW, passo - 10, 12).fillOpacity(0.09).fill(C.brc).restore();
    d.roundedRect(MX, yy, 7, passo - 10, 3).fill(cor);
    T(d, String(i + 1), MX + 24, yy + 11, { f: "b", s: 27, c: cor });
    T(d, cabe(d, it.t, "b", 23, 520), MX + 66, yy + 14, { f: "b", s: 23, c: C.brc });
    T(d, cabe(d, it.s, "r", 19, LW - 640), MX + 610, yy + 17, { s: 19, c: "#d5e1f3" });
  });
}
// Entradas para cima, saídas para baixo.
function fluxo(d, x, y, w, h, l, rot) {
  const mE = Math.max(...l.map((i) => i.e), 1), mS = Math.max(...l.map((i) => i.s), 1), util = h - 74, base = y + 22 + util * mE / (mE + mS), k = util / (mE + mS), bw = w / l.length, iE = l.findIndex((i) => i.e === mE), iS = l.findIndex((i) => i.s === mS);
  d.rect(x, base, w, 2).fill("#c9d0da");
  const centro = (t, i, yy, c) => { const lw = larg(d, t, "b", 16); T(d, t, Math.min(x + w - lw, Math.max(x, x + i * bw + bw / 2 - lw / 2)), yy, { f: "b", s: 16, c }); };
  l.forEach((i, n) => {
    const bx = x + n * bw + bw * 0.14, ww = bw * 0.72;
    if (i.e > 0) { const hh = Math.max(4, i.e * k); d.roundedRect(bx, base - hh, ww, hh, Math.min(4, ww / 3)).fill(VERDE); }
    if (i.s > 0) { const hh = Math.max(4, i.s * k); d.roundedRect(bx, base + 2, ww, hh, Math.min(4, ww / 3)).fill(VERM); }
    const r = rot(i, n); if (r) T(d, r, x + n * bw - 20, y + h - 26, { s: 16, c: C.tx2, w: bw + 40, a: "center" });
  });
  if (iE >= 0) centro(cur(mE), iE, base - mE * k - 23, VERDE);
  if (iS >= 0) centro(cur(mS), iS, base + mS * k + 4, VERM);
}
function legenda(d, x, y) { d.circle(x + 7, y + 11, 7).fill(VERDE); T(d, "Entrou", x + 20, y, { s: 17, c: C.tx2 }); d.circle(x + 107, y + 11, 7).fill(VERM); T(d, "Saiu", x + 120, y, { s: 17, c: C.tx2 }); }
const bloco = (d, x, y, w, h, t, dir) => { caixa(d, x, y, w, h, C.fundo); T(d, t, x + 22, y + 16, { f: "b", s: 22, c: C.navy }); if (dir) T(d, dir[0], x + 22, y + 16, { f: "b", s: 22, c: dir[1], w: w - 44, a: "right" }); };
// linhas: [nome, detalhe, valor, cor]
function linhas(d, x, y, w, l, max, nada, rh = 42) {
  if (!l.length) return T(d, nada, x + 22, y + 6, { s: 19, c: C.tx2, w: w - 44 });
  const corta = l.length > max;
  l.slice(0, corta ? max - 1 : max).forEach(([n, det, v, cor], i) => {
    const yy = y + i * rh, lv = larg(d, v, "b", 20), nn = cabe(d, n, "m", 20, w - lv - 70 - (det ? larg(d, det, "r", 17) + 12 : 0));
    T(d, nn, x + 22, yy + 7, { f: "m", s: 20 }); if (det) T(d, det, x + 32 + larg(d, nn, "m", 20), yy + 10, { s: 17, c: cor || C.tx2 });
    T(d, v, x + 22, yy + 7, { f: "b", s: 20, c: C.navy, w: w - 44, a: "right" }); d.rect(x + 22, yy + rh - 2, w - 44, 1).fill("#dfe3e9");
  });
  if (corta) T(d, `e mais ${l.length - max + 1}`, x + 22, y + (max - 1) * rh + 8, { s: 18, c: C.tx2 });
}
const comp = (a, b, bomSobe, m) => (!b ? `${nomeMes(m)} no mesmo dia: nada` : (Math.round(100 * (a - b) / b) === 0 ? `igual a ${nomeMes(m)} (${cur(b)})` : `${Math.abs(Math.round(100 * (a - b) / b))}% ${a > b ? "a mais" : "a menos"} que ${nomeMes(m)} (${cur(b)})`));

export async function pdfDono(R) {
  const { d, fim } = novoDoc(R.tipo === "noite" ? "Fechamento do dia" : "Relatório da manhã");
  const marca = "ES Soluções Digitais", ext = porExtenso(R.hoje), data = ext[0].toUpperCase() + ext.slice(1);
  if (R.tipo === "noite") noite(d, R, marca, data); else manha(d, R, marca, data);
  d.end();
  return fim;
}

function manha(d, R, marca, data) {
  const P = R.projetos, M = R.mes, rod = marca + " · Relatório da manhã · " + data; let n = 2;
  capa(d, marca, "Bom dia, Eliel", data);
  quadros(d, 164, [
    { v: String(P.atrasados), l: P.atrasados === 1 ? "projeto atrasado" : "projetos atrasados", cor: P.atrasados ? "#e5484d" : "#2ecc71" },
    { v: cur(R.receber.hoje), l: "vence hoje para receber" },
    { v: cur(R.pagar.ja), l: "para pagar agora", cor: R.pagar.ja ? "#e0912f" : "" },
    { v: cur(M.sobrou), l: M.fecha ? "sobrou em " + nomeMes(M.m) : "sobrou no mês até agora", cor: M.sobrou < 0 ? "#e5484d" : "#2ecc71" }]);
  T(d, "PARA ABRIR O OLHO HOJE", MX, 308, { f: "b", s: 18, c: "#8fc0ff" });
  if (R.prioridades.length) lista(d, 338, R.prioridades); else T(d, "Nada urgente. Nenhum atraso, nada vencido e nada para pagar hoje.", MX, 346, { s: 26, c: C.brc });

  // projetos
  let y = pagina(d, n++, "Projetos", P.andamento ? `${P.andamento} em andamento · ${P.comVoce} ${P.comVoce === 1 ? "depende" : "dependem"} de você · ${P.comCliente} ${P.comCliente === 1 ? "espera" : "esperam"} o cliente` : "Nenhum projeto em andamento", rod);
  const qw = (LW - 54) / 4;
  [[P.andamento, "em andamento", C.navy], [P.atrasados, P.atrasados === 1 ? "atrasado" : "atrasados", P.atrasados ? C.ruim : C.bom], [P.perto, "entregas em 7 dias", C.navy], [P.parados, "parados há 5+ dias", P.parados ? C.am : C.bom]].forEach(([v, l, c], i) => mini(d, MX + i * (qw + 18), y, qw, 92, String(v), l, C.fundo, c, 34));
  y += 110;
  if (!P.lista.length) { caixa(d, MX, y, LW, 120, C.fundo); T(d, "Nenhum projeto aberto no Gestão 360. Para aparecer aqui, escreva no grupo Financeiro, por exemplo: Silva fechou site 599, vendedor Guilherme, prazo 10 dias.", MX + 28, y + 30, { s: 22, c: C.tx2, w: LW - 56, h: 70 }); }
  else {
    const sit = (p) => (p.pausado ? { pilula: "Pausado", cor: C.cz } : p.entregue ? { pilula: "Falta receber", cor: C.az } : p.atraso ? { pilula: "Atrasado " + dias(p.atraso), cor: C.ruim } : p.parado >= 5 ? { pilula: "Parado " + dias(p.parado), cor: C.am } : p.dias != null && p.dias <= 2 ? { pilula: p.dias === 0 ? "Entrega hoje" : p.dias === 1 ? "Entrega amanhã" : "Em 2 dias", cor: C.lar } : { pilula: "No prazo", cor: C.bom });
    const max = 8, l = P.lista.slice(0, P.lista.length > max ? max - 1 : max);
    const yy = tabela(d, MX, y, LW, [{ t: "Cliente", w: 0.26, b: 1 }, { t: "O que falta agora", w: 0.2 }, { t: "Está com", w: 0.12 }, { t: "Andamento", w: 0.14 }, { t: "Entrega", w: 0.1 }, { t: "Situação", w: 0.18 }],
      l.map((p) => ({ c: [p.cliente, p.etapa, p.com === "cliente" ? "Cliente" : "Você", { barra: p.feitas / p.total }, p.due ? ddmm(p.due) : "sem prazo", sit(p)] })), { fs: 20, rh: 37 });
    if (P.lista.length > max) T(d, `e mais ${P.lista.length - l.length} no Gestão 360`, MX + 8, yy + 6, { s: 18, c: C.tx2 });
  }
  const pior = P.lista.find((p) => p.atraso), par = P.lista.find((p) => !p.atraso && !p.pausado && !p.entregue && p.parado >= 5);
  concl(d, pior ? `Comece por ${pior.cliente}: ${dias(pior.atraso)} de atraso, falta ${pior.etapa}${pior.com === "cliente" ? " e depende do cliente. Cobre a resposta dele." : " e depende de você."}` : par ? `Nenhum atraso, mas ${par.cliente} não anda há ${dias(par.parado)}. Falta ${par.etapa}.` : P.andamento ? "Tudo no prazo." : "Lance os clientes em andamento para eu avisar antes de atrasar.", "ATENÇÃO");

  // o mês
  const nm = nomeMes(M.m), Nm = nm[0].toUpperCase() + nm.slice(1), a = M.antes;
  y = pagina(d, n++, M.fecha ? `Fechamento de ${nm}` : `Como está ${nm}`, M.fecha ? "O mês inteiro, pelo dinheiro que entrou e saiu de verdade" : `Até ${ddmm(M.ate)}, pelo dinheiro que entrou e saiu de verdade`, rod);
  const pq = M.fecha ? [cur(M.valorVendas), M.vendas + (M.vendas === 1 ? " venda no mês" : " vendas no mês"), C.navy] : [cur(M.previsao), "previsão para o fim do mês", M.previsao < 0 ? C.ruim : C.navy];
  [[cur(M.entrou), comp(M.entrou, a.entrou, 1, a.m), VERDE, "ENTROU"], [cur(M.saiu), comp(M.saiu, a.saiu, 0, a.m), VERM, "SAIU"], [cur(M.sobrou), `${nomeMes(a.m)}: ${cur(a.sobrou)}`, M.sobrou < 0 ? C.ruim : C.navy, M.sobrou < 0 ? "FALTOU" : "SOBROU"], [...pq, M.fecha ? "VENDAS" : "DEVE FECHAR EM"]].forEach(([v, l, c, t], i) => {
    const x = MX + i * (qw + 18); caixa(d, x, y, qw, 126, C.fundo); T(d, t, x + 20, y + 13, { f: "b", s: 15, c: C.tx2 }); T(d, v, x + 20, y + 32, { f: "b", s: 36, c }); T(d, cabe(d, l, "r", 16, qw - 32), x + 20, y + 91, { s: 16, c: C.tx2 }); });
  y += 144; const gw = LW * 0.6, hh = 276;
  caixa(d, MX, y, gw, hh, C.fundo); T(d, "Dia a dia", MX + 22, y + 14, { f: "b", s: 21, c: C.navy }); legenda(d, MX + gw - 200, y + 16);
  if (M.entrou || M.saiu) fluxo(d, MX + 22, y + 46, gw - 44, hh - 54, M.porDia, (i) => (/-(01|05|10|15|20|25|30)$/.test(i.d) ? String(Number(i.d.slice(8))) : "")); else T(d, "Nenhum dinheiro entrou ou saiu ainda neste mês.", MX + 22, y + 110, { s: 20, c: C.tx2 });
  const gx = MX + gw + 20, gg = LW - gw - 20; caixa(d, gx, y, gg, hh, C.fundo); T(d, "Para onde foi o dinheiro", gx + 22, y + 14, { f: "b", s: 21, c: C.navy });
  const g4 = M.gastos.slice(0, M.gastos.length > 4 ? 3 : 4); if (M.gastos.length > 4) g4.push({ n: "Outros", v: M.gastos.slice(3).reduce((q, x) => q + x.v, 0) });
  if (g4.length) hbar(d, gx + 22, y + 52, gg - 40, g4.map((g) => ({ r: g.n, v: g.v, txt: cur(g.v) })), VERM, 54); else T(d, "Nenhum gasto lançado.", gx + 22, y + 60, { s: 20, c: C.tx2 });
  concl(d, M.fecha ? `${Nm} fechou com ${rs(M.sobrou)}. ${M.vendas} ${M.vendas === 1 ? "venda" : "vendas"}, no total de ${rs(M.valorVendas)}.` : `${M.vendas} ${M.vendas === 1 ? "venda" : "vendas"} no mês (${rs(M.valorVendas)}). Até o fim do mês ainda devem entrar ${rs(M.vaiEntrar)} e sair ${rs(M.vaiSair)}.` + (R.receber.vencido ? ` Os ${rs(R.receber.vencido)} vencidos ficam fora da previsão.` : ""), "RESUMO");

  // a receber, a pagar, ontem
  y = pagina(d, n++, "Quem te deve e o que pagar", `Ontem entrou ${rs(R.ontem.entrou)} e saiu ${rs(R.ontem.saiu)}`, rod);
  const cw = (LW - 20) / 2, ch = 414;
  bloco(d, MX, y, cw, ch, "Clientes devendo", [rs(R.receber.vencido), R.receber.vencido ? C.ruim : C.bom]);
  linhas(d, MX, y + 60, cw, R.receber.devem.map((x) => [x.n, "há " + dias(x.dias), rs(x.v), x.dias > 30 ? C.ruim : C.am]), 8, "Ninguém está devendo.");
  const px = MX + cw + 20, h1 = 262;
  bloco(d, px, y, cw, h1, "Pagar até " + ddmm(new Date(Date.parse(R.hoje) + 7 * 864e5).toISOString().slice(0, 10)), [rs(R.pagar.ja + R.pagar.semana), C.navy]);
  linhas(d, px, y + 56, cw, R.pagar.lista.map((x) => [x.n, (x.com ? "comissão · " : "") + (x.d === R.hoje && !x.venceu ? "hoje" : x.com && x.venceu ? "já venceu" : x.venceu ? "venceu " + ddmm(x.d) : ddmm(x.d)), rs(x.v), x.venceu ? C.ruim : C.tx2]), 4, "Nada para pagar nos próximos 7 dias.", 46);
  const o = R.ontem.itens.length || !R.hojeDia.itens.length ? R.ontem : R.hojeDia;
  bloco(d, px, y + h1 + 16, cw, ch - h1 - 16, o === R.ontem ? "Ontem, " + ddmm(R.ontem.dia) : "Hoje até agora");
  linhas(d, px, y + h1 + 58, cw, o.itens.map((x) => [x.n, x.e ? "entrou" : "gasto", rs(x.v), x.e ? VERDE : VERM]), 2, "Nada lançado. Se gastou ou recebeu, escreva no grupo.", 40);
  const m1 = R.receber.devem[0];
  concl(d, m1 ? `Se todos pagarem, entram ${rs(R.receber.vencido)}. O maior é ${m1.n}, ${rs(m1.v)}. Se alguém daqui já pagou, escreva no grupo: ${m1.n} pagou.` : "Nenhum cliente em atraso.", "ATENÇÃO");

  // segunda-feira
  const S = R.semana;
  if (S) {
    y = pagina(d, n++, "Como foi a semana", `De ${ddmm(S.de)} a ${ddmm(S.ate)}`, rod);
    const h = (m) => Math.floor(m / 60) + "h" + String(m % 60).padStart(2, "0");
    [[cur(S.entrou), "entrou", VERDE], [cur(S.saiu), "saiu", VERM], [String(S.vendas), (S.vendas === 1 ? "venda" : "vendas") + " · " + cur(S.valorVendas), C.navy], [String(S.entregues.length), (S.entregues.length === 1 ? "projeto entregue" : "projetos entregues"), C.navy]].forEach(([v, l, c], i) => mini(d, MX + i * (qw + 18), y, qw, 100, v, l, C.fundo, c, 36));
    y += 118; caixa(d, MX, y, gw, 300, C.fundo); T(d, "Dinheiro na semana", MX + 22, y + 14, { f: "b", s: 21, c: C.navy }); legenda(d, MX + gw - 200, y + 16);
    if (S.entrou || S.saiu) fluxo(d, MX + 22, y + 46, gw - 44, 246, S.dias, (i) => ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"][diaSem(i.d)]); else T(d, "Nenhum dinheiro entrou ou saiu na semana.", MX + 22, y + 110, { s: 20, c: C.tx2 });
    caixa(d, gx, y, gg, 300, C.fundo); T(d, "Vendas e entregas", gx + 22, y + 14, { f: "b", s: 21, c: C.navy });
    linhas(d, gx, y + 54, gg, [...S.quem.map((v) => [v.n, "fechou", rs(v.v), VERDE]), ...S.entregues.map((e) => [e, "", "Entregue", ""])], 5, "Nenhuma venda e nenhuma entrega na semana.", 46);
    concl(d, `${S.etapas} ${S.etapas === 1 ? "etapa concluída" : "etapas concluídas"} nos projetos` + (S.minutos ? ` e ${h(S.minutos)} trabalhadas.` : ". Nenhuma hora de trabalho foi lançada."), "SEMANA");
  }
}

function noite(d, R, marca, data) {
  const H1 = R.hojeDia, A = R.amanha, M = R.mes, h = (m) => Math.floor(m / 60) + "h" + String(m % 60).padStart(2, "0");
  capa(d, marca, "Como foi o dia", data);
  quadros(d, 164, [{ v: cur(H1.entrou), l: "entrou hoje", cor: H1.entrou ? "#2ecc71" : "" }, { v: cur(H1.saiu), l: "gastou hoje", cor: H1.saiu ? "#e5484d" : "" }, { v: String(R.vendasHoje.length), l: R.vendasHoje.length === 1 ? "venda hoje" : "vendas hoje" }, { v: cur(M.sobrou), l: "sobrou no mês até agora", cor: M.sobrou < 0 ? "#e5484d" : "#2ecc71" }]);
  const y = 308, cw = (LW - 40) / 3, ch = 286;
  const col = (i, t, l, nada) => {
    const x = MX + i * (cw + 20);
    caixa(d, x, y, cw, ch, C.brc); T(d, t, x + 22, y + 16, { f: "b", s: 22, c: C.navy });
    linhas(d, x, y + 58, cw, l, 5, nada, 43);
  };
  col(0, "O dinheiro de hoje", H1.itens.map((x) => [x.n, "", (x.e ? "+ " : "- ") + rs(x.v), ""]), "Nada lançado hoje.");
  col(1, "O que andou" + (R.trabalhado ? " · " + h(R.trabalhado) : ""), [...R.vendasHoje.map((v) => [v.n, "", "Fechou", ""]), ...R.etapasHoje.map((e) => [e.cliente, "", e.etapa, ""])], "Nenhuma venda e nenhuma etapa concluída hoje.");
  const FZ = R.fazer || { atrasado: [], hoje: [], amanha: [] }, CUR = { site1: "Site", reformulacao: "Ajustes", noar: "No ar", google: "Google", instagram: "Instagram", entrega: "Entrega" };
  col(2, "Amanhã, " + ddmm(A.dia), [...[...FZ.atrasado, ...FZ.hoje].map((x) => [x.cliente, "ficou de hoje", CUR[x.k] || x.k, VERM]), ...FZ.amanha.map((x) => [x.cliente, "", CUR[x.k] || x.k, ""]), ...A.entregas.map((e) => [e, "", "Entrega", ""]), ...A.receber.map((x) => [x.n, "receber", rs(x.v), VERDE]), ...A.pagar.map((x) => [x.n, "pagar", rs(x.v), VERM])], "Nada marcado para amanhã.");
  d.save().roundedRect(MX, 612, LW, 70, 12).fillOpacity(0.12).fill(C.brc).restore();
  T(d, "Faltou lançar algo?", MX + 26, 632, { f: "b", s: 22, c: "#8fc0ff" });
  T(d, "Escreva no grupo, por exemplo: Gastei 35 de uber. Assim o relatório da manhã sai certo.", MX + 270, 634, { s: 20, c: C.brc });
}
