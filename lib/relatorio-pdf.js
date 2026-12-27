// Relatórios da extensão ES Avisos: desenha o PDF (horizontal, 1280 x 720) a partir dos números prontos.
import PDFDocument from "pdfkit";
import fs from "node:fs";
import { fone, pct, milhar, ddmm, porExtenso } from "./relatorio-dados.js";

const W = 1280, H = 720, MX = 56, LW = W - 2 * MX;
const C = { az: "#257de0", azc: "#bcd6f5", navy: "#0c1f3d", tx: "#191919", tx2: "#5c6470", gr: "#e6e9ee", fundo: "#f3f6fb", bom: "#008a17", ruim: "#c62828", lar: "#f47230", am: "#b26a00", cz: "#8a94a3", brc: "#ffffff" };

function fontes() {
  try {
    const f = (n) => fs.readFileSync(new URL(`./fontes/Poppins-${n}.ttf`, import.meta.url));
    return { r: f("Regular"), m: f("Medium"), b: f("Bold"), proprias: true };
  } catch (_) { return { r: "Helvetica", m: "Helvetica-Bold", b: "Helvetica-Bold", proprias: false }; }
}
function T(d, s, x, y, o = {}) {
  d.font(d._F[o.f || "r"]).fontSize(o.s || 22).fillColor(o.c || C.tx);
  const op = { lineBreak: !!o.w, align: o.a || "left", lineGap: o.lg == null ? -2 : o.lg };
  if (o.w) op.width = o.w;
  if (o.h) { op.height = o.h; op.ellipsis = true; }
  d.text(String(s == null ? "" : s), x, y, op);
  return d.y;
}
const larg = (d, s, f, sz) => { d.font(d._F[f]).fontSize(sz); return d.widthOfString(String(s)); };
const cabe = (d, s, f, sz, w) => { s = String(s == null ? "" : s); if (larg(d, s, f, sz) <= w) return s; while (s.length > 1 && larg(d, s + "…", f, sz) > w) s = s.slice(0, -1); return s.trimEnd() + "…"; };
const caixa = (d, x, y, w, h, cor, r = 14) => d.roundedRect(x, y, w, h, r).fill(cor);
function seta(d, x, y, cima, cor) { d.save().fillColor(cor); if (cima) d.polygon([x, y + 10], [x + 6, y], [x + 12, y + 10]); else d.polygon([x, y], [x + 12, y], [x + 6, y + 10]); d.fill().restore(); }
function pilula(d, x, y, txt, fundo, cor = C.brc, sz = 15) { const w = larg(d, txt, "m", sz) + 24; caixa(d, x, y, w, sz + 12, fundo, (sz + 12) / 2); T(d, txt, x + 12, y + 4, { f: "m", s: sz, c: cor }); return w; }

function capa(d, marca, titulo, sub, tam = 68) {
  d.addPage({ size: [W, H], margin: 0 });
  const g = d.linearGradient(0, 0, W, H); g.stop(0, "#081429").stop(0.6, "#0f2c5c").stop(1, "#1b4f9c");
  d.rect(0, 0, W, H).fill(g);
  T(d, marca.toUpperCase(), 64, 60, { f: "m", s: 20, c: "#8fc0ff" });
  const y = T(d, titulo, 64, 92, { f: "b", s: tam, c: C.brc, w: W - 128, lg: -14 });
  if (sub) T(d, sub, 64, y + 2, { s: 23, c: "#c9d8ee" });
  return y + (sub ? 44 : 8);
}
function kpi(d, x, y, w, h, valor, leg, comp, verde) {
  d.save().roundedRect(x, y, w, h, 16).fillOpacity(verde ? 0.2 : 0.1).fill(verde ? "#2ecc71" : C.brc).restore();
  T(d, valor, x + 18, y + 12, { f: "b", s: 50, c: C.brc });
  T(d, leg, x + 18, y + 76, { s: 17, c: "#dbe6f5", w: w - 30, h: 62 });
  if (comp) {
    const yy = y + h - 30;
    if (comp.dir) seta(d, x + 18, yy + 4, comp.dir > 0, comp.dir > 0 ? "#6fe08a" : "#ff8a80");
    T(d, comp.txt, x + 18 + (comp.dir ? 18 : 0), yy, { s: 15, c: "#b9c8de" });
  }
}
function faixa(d, y, rotulo, itens, corBarra) {
  const h = 70;
  d.save().roundedRect(64, y, W - 128, h, 10).fillOpacity(0.08).fill(C.brc).restore();
  d.rect(64, y, 5, h).fill(corBarra);
  T(d, rotulo.toUpperCase(), 84, y + 14, { f: "b", s: 16, c: corBarra, w: 150, lg: 0 });
  let x = 250; const cw = (W - 128 - 200) / itens.length;
  for (const [n, t] of itens) { T(d, n, x, y + 14, { f: "b", s: 30, c: C.brc }); const wn = larg(d, n, "b", 30); T(d, t, x + wn + 10, y + (larg(d, t, "r", 17) > cw - wn - 24 ? 10 : 21), { s: 17, c: "#e8eef8", w: cw - wn - 24, h: 60 }); x += cw; }
  return y + h;
}
function pagina(d, n, titulo, sub, rodape) {
  d.addPage({ size: [W, H], margin: 0 });
  d.rect(0, 0, W, H).fill(C.brc);
  T(d, String(n).padStart(2, "0"), MX, 34, { f: "b", s: 18, c: C.az });
  T(d, titulo, MX, 54, { f: "b", s: 40, c: C.navy });
  if (sub) T(d, sub, MX, 104, { s: 20, c: C.tx2, w: LW, h: 28 });
  T(d, rodape, MX, 688, { s: 14, c: "#9aa3af" });
  T(d, String(n), W - MX - 40, 688, { s: 14, c: "#9aa3af", w: 40, a: "right" });
  return 150;
}
function concl(d, texto, rotulo = "CONCLUSÃO") {
  caixa(d, MX, 586, LW, 84, C.navy);
  T(d, rotulo, MX + 24, 618, { f: "b", s: 16, c: "#8fc0ff" });
  const x = MX + 24 + Math.max(150, larg(d, rotulo, "b", 16) + 26);
  d.font(d._F.r).fontSize(20); const hh = d.heightOfString(texto, { width: W - MX - 24 - x, lineGap: -2 });
  T(d, texto, x, 586 + Math.max(8, (84 - Math.min(hh, 72)) / 2), { s: 20, c: C.brc, w: W - MX - 24 - x, h: 74 });
}
function vazio(d, y, texto) { caixa(d, MX, y, LW, 120, C.fundo); T(d, texto, MX + 30, y + 44, { s: 24, c: C.tx2, w: LW - 60 }); }
function mini(d, x, y, w, h, valor, leg, fundo = C.fundo, corV = C.navy, sv = 38) {
  caixa(d, x, y, w, h, fundo); T(d, valor, x + 20, y + 12, { f: "b", s: sv, c: corV }); T(d, leg, x + 20, y + 14 + sv * 1.25, { s: 18, c: C.tx2, w: w - 40, h: Math.max(30, h - 14 - sv * 1.25) });
}
function barras(d, x, y, w, h, itens, cor = C.az, fs = 20) {
  const n = itens.length, gap = Math.min(14, w / n * 0.2), bw = (w - gap * (n - 1)) / n, base = y + h - 40, topo = y + 34;
  const max = Math.max(...itens.map((i) => i.v), 0.0001) * 1.05;
  d.rect(x, base, w, 2).fill(C.gr);
  itens.forEach((it, i) => {
    const bx = x + i * (bw + gap), bh = Math.max(it.v > 0 ? 3 : 0, (base - topo) * it.v / max), by = base - bh;
    if (bh > 0) d.roundedRect(bx, by, bw, bh + 4, 5).fill(it.apagado ? "#dfe4ea" : it.dest ? cor : C.azc), d.rect(bx, base - Math.min(6, bh), bw, Math.min(6, bh)).fill(it.apagado ? "#dfe4ea" : it.dest ? cor : C.azc);
    T(d, it.txt, bx - 10, by - fs * 1.35, { f: it.dest ? "b" : "m", s: fs, c: it.apagado ? C.cz : C.tx, w: bw + 20, a: "center" });
    T(d, it.r, bx - 10, base + 10, { f: it.dest ? "b" : "r", s: fs, c: it.dest ? C.tx : C.tx2, w: bw + 20, a: "center" });
  });
}
function hbar(d, x, y, w, itens, cor = C.az, passo = 62) {
  const max = Math.max(...itens.map((i) => i.v), 0.0001);
  itens.forEach((it, i) => {
    const yy = y + i * passo, bw = Math.max(8, (w - 120) * it.v / max);
    T(d, cabe(d, it.r, "r", 20, w - 10), x, yy, { s: 20 });
    d.roundedRect(x, yy + 30, bw, 16, 4).fill(it.dest === false ? C.azc : cor);
    T(d, it.txt, x + bw + 12, yy + 24, { f: "b", s: 20 });
  });
  return y + itens.length * passo;
}
function tabela(d, x, y, w, cols, linhas, o = {}) {
  const fs = o.fs || 19, rh = o.rh || 36;
  let cx = x;
  for (const c of cols) { T(d, c.t.toUpperCase(), cx + 8, y, { f: "m", s: 13, c: C.tx2 }); cx += c.w * w; }
  d.rect(x, y + 22, w, 2).fill(C.gr);
  let yy = y + 28;
  for (const l of linhas) {
    if (l._alerta) d.rect(x, yy, w, rh).fill("#fdeeee");
    cx = x;
    cols.forEach((c, i) => {
      const v = l.c[i], cw = c.w * w;
      if (v && typeof v === "object" && v.pilula) pilula(d, cx + 8, yy + (rh - 27) / 2, v.pilula, v.cor);
      else if (v && typeof v === "object" && v.barra != null) { d.roundedRect(cx + 8, yy + rh / 2 - 6, cw - 30, 12, 6).fill("#eef1f5"); d.roundedRect(cx + 8, yy + rh / 2 - 6, Math.max(6, (cw - 30) * Math.min(1, v.barra)), 12, 6).fill(l._alerta ? C.ruim : C.az); }
      else T(d, cabe(d, v, c.b ? "b" : "r", fs, cw - 14), cx + 8, yy + (rh - fs * 1.4) / 2, { f: c.b || l._alerta ? "b" : "r", s: fs, c: l._alerta ? C.ruim : C.tx });
      cx += cw;
    });
    d.rect(x, yy + rh - 1, w, 1).fill(C.gr);
    yy += rh;
  }
  return yy;
}
function cartoes(d, y, itens) {
  const cw = (LW - 26) / 2, ch = 150;
  itens.forEach((it, i) => {
    const x = MX + (i % 2) * (cw + 26), yy = y + Math.floor(i / 2) * (ch + 16);
    caixa(d, x, yy, cw, ch, C.fundo);
    d.circle(x + 44, yy + 44, 22).fill(C.az); T(d, String(i + 1), x + 22, yy + 29, { f: "b", s: 22, c: C.brc, w: 44, a: "center" });
    T(d, cabe(d, it.t, "b", 23, cw - 110), x + 84, yy + 16, { f: "b", s: 23, c: C.navy });
    T(d, it.p, x + 84, yy + 50, { s: 18, w: cw - 106, h: 62 });
    T(d, cabe(d, it.s, "r", 15, cw - 106), x + 84, yy + 114, { s: 15, c: C.tx2 });
  });
}
const POUCO = "Poucos dados: ainda não dá para concluir";
function seloPouco(d, x, y) { const w = larg(d, POUCO, "m", 14) + 22; d.roundedRect(x, y, w, 26, 13).fill("#fff3d6"); T(d, POUCO, x + 11, y + 4, { f: "m", s: 14, c: "#8a5a00" }); }
function h3(d, x, y, t) { T(d, t, x, y, { f: "b", s: 23, c: C.navy }); return y + 40; }
function novoDoc(titulo = "Relatório de prospecção") {
  const F = fontes();
  const d = new PDFDocument({ autoFirstPage: false, size: [W, H], margin: 0, font: F.proprias ? F.r : "Helvetica", info: { Title: titulo, Author: "ES Soluções Digitais" } });
  d._F = F;
  const partes = []; d.on("data", (b) => partes.push(b));
  const fim = new Promise((ok, erro) => { d.on("end", () => ok(Buffer.concat(partes))); d.on("error", erro); });
  return { d, fim, proprias: F.proprias };
}
const COR_TIPO = { "Ligação": C.ruim, "Pergunta": "#1a5fc0", "Site": C.am, "Sugestão": C.tx2 };
const COR_TEMP = { Quente: C.ruim, Morno: C.am, Frio: C.tx2 };

// ------------------------------------------------------------------ relatório do dia
export async function pdfDia(R) {
  const { d, fim } = novoDoc();
  const rod = "ES Soluções Digitais · Relatório do dia · " + R.titulo;
  const { N, M } = R;
  const cmp = (v, m) => m == null ? { txt: "sem média ainda" } : v === m ? { txt: "igual à sua média" } : { dir: v > m ? 1 : -1, txt: Math.abs(v - m) + " · média: " + m };
  const T1 = R.titulo.charAt(0).toUpperCase() + R.titulo.slice(1).replace(/ de \d{4}$/, "");
  let y = capa(d, "ES Soluções Digitais · Relatório do dia", T1, "", 56);
  const kw = (W - 128 - 5 * 12) / 6, ky = y + 6;
  [[milhar(N.env), "mensagens enviadas", cmp(N.env, M.env)], [N.resp, "respostas de clientes", cmp(N.resp, M.resp)], [N.site, "sites enviados", cmp(N.site, M.site)],
    [N.preco, "preços enviados", cmp(N.preco, M.preco)], [N.fu, "follow-ups · " + N.fuResp + " responderam", cmp(N.fu, M.fu)], [N.vendas, (N.vendas === 1 ? "venda" : "vendas") + (N.valor ? " · R$ " + milhar(N.valor) : ""), cmp(N.vendas, M.vendas), true]]
    .forEach((k, i) => kpi(d, 64 + i * (kw + 12), ky, kw, 168, String(k[0]), k[1], k[2], k[3]));
  y = ky + 168 + 14;
  const p = R.precisam, pl = (n, a, b) => n === 1 ? a : b;
  y = faixa(d, y, "Precisam de você", [[String(p.perg), pl(p.perg, "conversa esperando resposta", "conversas esperando resposta")], [String(p.lig), pl(p.lig, "pediu ligação", "pediram ligação")], [String(p.site), pl(p.site, "site que o robô não montou", "sites que o robô não montou")], [String(p.sug), pl(p.sug, "sugestão sem o seu ok", "sugestões sem o seu ok")]], "#ffd87a") + 10;
  y = faixa(d, y, "Amanhã deve trazer", [[milhar(R.amanha.limite), "mensagens novas (limite dos WhatsApps)"], [String(R.amanha.fu), pl(R.amanha.fu, "follow-up agendado", "follow-ups agendados")], [String(R.amanha.quentes), pl(R.amanha.quentes, "cliente quente na fila", "clientes quentes na fila")]], "#8fc0ff") + 16;
  T(d, "Leitura do dia: ", 64, y, { f: "b", s: 20, c: C.brc }); T(d, R.leitura, 64 + larg(d, "Leitura do dia: ", "b", 20), y, { s: 20, c: "#e8eef8", w: W - 128 - 170, h: 60 });

  y = pagina(d, 1, "Seu plano para amanhã", "Por ordem de prioridade: primeiro quem está mais perto de fechar", rod);
  cartoes(d, y, R.plano);

  y = pagina(d, 2, "Quem está em aberto", "Tudo o que ficou parado esperando você, do mais urgente para o menos", rod);
  if (!R.abertos.length) vazio(d, y, R.temSnap ? "Nenhuma conversa ficou parada hoje." : "Os WhatsApps ainda não mandaram a lista de conversas paradas.");
  else {
    const max = 11, lista = R.abertos.slice(0, max);
    tabela(d, MX, y, LW, [{ t: "Tipo", w: 0.12 }, { t: "Cliente", w: 0.18, b: 1 }, { t: "De onde veio", w: 0.15 }, { t: "O que precisa", w: 0.47 }, { t: "Desde", w: 0.08 }],
      lista.map((a) => ({ c: [{ pilula: a.tipo, cor: COR_TIPO[a.tipo] }, fone(a.n), a.rot, a.txt, a.desde] })), { rh: 36 });
    const lig = R.abertos.filter((a) => a.tipo === "Ligação").length;
    concl(d, R.abertos.length + (R.abertos.length === 1 ? " conversa depende" : " conversas dependem") + " de você." + (lig ? " " + (lig === 1 ? "O pedido de ligação vem" : "Os pedidos de ligação vêm") + " primeiro." : "") + (R.abertos.length > max ? " A tabela mostra as " + max + " mais urgentes." : ""), "RESUMO");
  }

  y = pagina(d, 3, "Follow-up: hoje e amanhã", "O que saiu hoje, o que está agendado e quem deixa de receber", rod);
  const F = R.follow, cw = (LW - 40) / 3, chh = 418;
  const bloco = (i, titulo, fundo, grande, leg, q, st, linhas, rodp) => {
    const x = MX + i * (cw + 20); caixa(d, x, y, cw, chh, fundo);
    T(d, titulo, x + 20, y + 14, { f: "b", s: 22, c: C.navy });
    T(d, String(grande), x + 20, y + 44, { f: "b", s: 44, c: C.navy }); T(d, leg, x + 30 + larg(d, String(grande), "b", 44), y + 66, { s: 17, c: C.tx2 });
    let yy = y + 112;
    if (q) { const qw = (cw - 40 - 18) / 4; [["site · 1ª", q.s1], ["site · 2ª", q.s2], ["preço · 1ª", q.p1], ["preço · 2ª", q.p2]].forEach(([t, n], j) => { caixa(d, x + 20 + j * (qw + 6), yy, qw, 62, C.brc, 8); T(d, String(n), x + 20 + j * (qw + 6), yy + 4, { f: "b", s: 22, w: qw, a: "center" }); T(d, t, x + 20 + j * (qw + 6), yy + 36, { s: 13, c: C.tx2, w: qw, a: "center" }); }); yy += 76; }
    T(d, st.toUpperCase(), x + 20, yy, { f: "m", s: 13, c: C.tx2 }); yy += 22;
    const cabem = Math.floor((y + chh - (rodp ? 44 : 14) - yy) / 28);
    linhas.slice(0, cabem).forEach((l, j) => {
      if (j === cabem - 1 && linhas.length > cabem) { T(d, "e mais " + (linhas.length - cabem + 1), x + 20, yy, { s: 16, c: C.tx2 }); return; }
      T(d, l[0], x + 20, yy, { f: "b", s: 16 }); T(d, cabe(d, l[1], "r", 16, cw - 210), x + 20, yy, { s: 16, c: C.tx2, w: cw - 40, a: "right" }); d.rect(x + 20, yy + 25, cw - 40, 1).fill("#dfe3e9"); yy += 28;
    });
    if (!linhas.length) T(d, "Ninguém hoje.", x + 20, yy, { s: 16, c: C.tx2 });
    if (rodp) T(d, rodp, x + 20, y + chh - 34, { s: 15, c: C.tx2 });
  };
  bloco(0, "Feito hoje", C.fundo, F.hoje.total, "enviados · " + F.hoje.resp + (F.hoje.resp === 1 ? " respondeu" : " responderam"), F.hoje, "Quem respondeu", F.hoje.quem.map((q) => [fone(q.n), q.txt]));
  bloco(1, "Agendado para " + ddmm(R.amanha.dia), "#eaf3ff", F.amanha.total, "vão sair das 7h às 20h", F.amanha, "Os primeiros da fila", F.amanha.lista.map((q) => [fone(q.n), (q.fq === "preco" ? "Preço" : "Site") + " · " + q.fn + "ª mensagem"]), "Para tirar alguém: tirar follow + final do número");
  bloco(2, "Saindo da fila", "#fdeeee", F.saindo.length, "sem resposta à 2ª mensagem", null, "O automático para aqui", F.saindo.map((q) => [fone(q.n), q.txt]));
  concl(d, F.hoje.total ? F.hoje.resp + " de " + F.hoje.total + (F.hoje.resp === 1 ? " respondeu" : " responderam") + " ao follow-up de hoje (" + pct(F.hoje.resp, F.hoje.total, 0) + ")." + (F.amanha.total ? " No próximo dia útil saem " + F.amanha.total + "." : "") : "Nenhum follow-up saiu hoje." + (F.amanha.total ? " No próximo dia útil saem " + F.amanha.total + "." : ""), "RESUMO");

  y = pagina(d, 4, "Quem pediu o preço hoje", "Os clientes que receberam o preço e a proposta, e o que cada um fez depois", rod);
  const tw = LW * 0.7;
  if (!R.precoHoje.length) { caixa(d, MX, y, tw, 120, C.fundo); T(d, "Nenhum preço enviado hoje.", MX + 30, y + 44, { s: 24, c: C.tx2 }); }
  else tabela(d, MX, y, tw, [{ t: "Cliente", w: 0.27, b: 1 }, { t: "Cidade", w: 0.28 }, { t: "De onde veio", w: 0.21 }, { t: "Depois do preço", w: 0.24 }], R.precoHoje.slice(0, 11).map((l) => ({ c: [fone(l.n), l.lugar || "-", l.rot, l.depois] })), { rh: 36 });
  const sx = MX + tw + 30, sw = LW - tw - 30;
  if (R.vendasDia.length) { caixa(d, sx, y, sw, 44 + 62 * Math.min(4, R.vendasDia.length) + 8, "#e7f6ea"); T(d, R.vendasDia.length + (R.vendasDia.length === 1 ? " venda" : " vendas"), sx + 18, y + 10, { f: "b", s: 30, c: C.bom }); R.vendasDia.slice(0, 4).forEach((v, i) => { T(d, fone(v.n), sx + 18, y + 54 + i * 62, { f: "b", s: 17 }); T(d, cabe(d, (v.lugar ? v.lugar + " · " : "") + v.sv + " · R$ " + milhar(v.v), "r", 16, sw - 36), sx + 18, y + 78 + i * 62, { s: 16, c: C.tx2 }); }); }
  else mini(d, sx, y, sw, 130, "0 vendas", "Nenhuma venda registrada hoje.", C.fundo, C.navy, 30);
  const calados = R.precoHoje.filter((l) => l.d.calado).length;
  mini(d, sx, y + (R.vendasDia.length ? 44 + 62 * Math.min(4, R.vendasDia.length) + 24 : 146), sw, 140, calados + " de " + R.precoHoje.length, "ainda não disseram nada depois do preço. Entram no follow-up.", C.fundo, C.navy, 30);
  if (R.precoHoje.length) concl(d, "Dos " + R.precoHoje.length + " que receberam o preço, " + (R.precoHoje.length - calados) + " continuaram a conversa e " + calados + " ainda não responderam.", "RESUMO");

  y = pagina(d, 5, "Quem recebeu o site hoje", "Os clientes que receberam a prévia do site, e o que cada um fez depois", rod);
  if (!R.siteHoje.length) vazio(d, y, "Nenhum site enviado hoje.");
  else {
    const col = [{ t: "Cliente", w: 0.3, b: 1 }, { t: "Cidade", w: 0.28 }, { t: "De onde veio", w: 0.2 }, { t: "Depois do site", w: 0.22 }];
    const mapa = (l) => ({ c: [fone(l.n), l.lugar || "-", l.rot, l.depois] });
    const meio = (LW - 28) / 2, cab = 11, lista = R.siteHoje.slice(0, cab * 2), corte = Math.ceil(lista.length / 2);
    tabela(d, MX, y, meio, col, lista.slice(0, corte).map(mapa), { fs: 16, rh: 34 });
    if (lista.length > corte) tabela(d, MX + meio + 28, y, meio, col, lista.slice(corte).map(mapa), { fs: 16, rh: 34 });
    const cal = R.siteHoje.filter((l) => l.d.calado).length;
    concl(d, "Dos " + R.siteHoje.length + " sites enviados, " + (R.siteHoje.length - cal) + " já tiveram alguma reação e " + cal + " ainda não responderam." + (R.siteHoje.length > cab * 2 ? " A tabela mostra os " + cab * 2 + " primeiros." : ""), "RESUMO");
  }

  y = pagina(d, 6, "Cada WhatsApp e problemas do dia", "Quanto cada número enviou e o que deu errado", rod);
  const ww = LW * 0.66, rh = Math.max(26, Math.min(36, Math.floor(470 / Math.max(1, R.porWa.length + 1))));
  if (!R.porWa.length) { caixa(d, MX, y, ww, 120, C.fundo); T(d, "Nenhum WhatsApp registrou movimento hoje.", MX + 30, y + 44, { s: 22, c: C.tx2 }); }
  else tabela(d, MX, y, ww, [{ t: "Número", w: 0.24 }, { t: "Enviadas", w: 0.16 }, { t: "Respostas", w: 0.14 }, { t: "Sites", w: 0.1 }, { t: "Preços", w: 0.1 }, { t: "Situação", w: 0.26 }],
    R.porWa.map((w) => ({ _alerta: w.alerta, c: [w.rot, w.lim ? w.env + " de " + w.lim : String(w.env), w.resp, w.site, w.preco, w.sit] })), { fs: Math.min(19, rh - 14), rh });
  const px = MX + ww + 30, pw = LW - ww - 30;
  caixa(d, px, y, pw, 330, R.problemas.length ? "#fdeeee" : "#e7f6ea");
  T(d, R.problemas.length ? R.problemas.length + (R.problemas.length === 1 ? " problema" : " problemas") : "Sem problemas", px + 20, y + 14, { f: "b", s: 28, c: R.problemas.length ? C.ruim : C.bom });
  let py = y + 62;
  for (const t of R.problemas.slice(0, 4)) { py = T(d, t, px + 20, py, { s: 16, c: C.tx, w: pw - 40, h: 70 }) + 10; }
  if (!R.problemas.length) T(d, "Todos os WhatsApps deram sinal e nenhum envio parou no meio.", px + 20, py, { s: 17, c: C.tx2, w: pw - 40 });
  // O que não virou aviso no grupo (12 por página, até 3 páginas)
  const Q = R.quietos || [], porPg = 12, pgs = Math.min(3, Math.ceil(Q.length / porPg));
  for (let i = 0; i < Math.max(1, pgs); i++) {
    y = pagina(d, 7 + i, "O que não avisei no grupo", "Mensagens que não pediam nada de você. Se alguma devia ter chegado, me fale que eu ajusto o filtro", rod);
    if (!Q.length) { vazio(d, y, "Hoje tudo o que os clientes escreveram virou aviso ou envio automático."); break; }
    tabela(d, MX, y, LW, [{ t: "Cliente", w: 0.17 }, { t: "WhatsApp", w: 0.12 }, { t: "Motivo", w: 0.17 }, { t: "O que escreveu", w: 0.54 }],
      Q.slice(i * porPg, (i + 1) * porPg).map((q) => ({ c: [fone(q.n), q.rot, q.motivo, q.x] })), { fs: 16, rh: 36 });
    if (i === Math.max(1, pgs) - 1) concl(d, Q.length + (Q.length === 1 ? " mensagem não virou aviso" : " mensagens não viraram aviso") + " hoje: " + Q.filter((q) => q.motivo === "Sem interesse").length + " sem interesse, " + Q.filter((q) => q.motivo === "Resposta automática").length + " de resposta automática e " + Q.filter((q) => q.motivo === "Sem pedido").length + " sem pedido." + (Q.length > porPg * 3 ? " A lista mostra as " + porPg * 3 + " primeiras." : ""), "RESUMO");
  }
  d.end();
  return fim;
}

// ------------------------------------------------------------------ relatório da semana
export async function pdfSemana(R) {
  const { d, fim } = novoDoc();
  const rod = "ES Soluções Digitais · Relatório semanal de prospecção · " + R.titulo;
  const { N, A, C: K } = R;
  const varia = (a, b) => !b ? { txt: "sem semana anterior" } : a === b ? { txt: "igual à semana anterior" } : { dir: a > b ? 1 : -1, txt: Math.round(100 * Math.abs(a - b) / b) + "% vs. semana anterior" };
  let y = capa(d, "ES Soluções Digitais", "Relatório semanal\nde prospecção", R.titulo + " · " + R.was.length + " WhatsApps", 66);
  const kw = (W - 128 - 4 * 14) / 5;
  [[milhar(N.env), "mensagens enviadas", varia(N.env, A.env)], [milhar(N.resp), "responderam (" + pct(N.resp, N.env) + ")", varia(N.resp, A.resp)], [N.site, "sites enviados", varia(N.site, A.site)], [N.preco, "preços enviados", varia(N.preco, A.preco)],
    [N.vendas, (N.vendas === 1 ? "venda" : "vendas") + (N.valor ? " · R$ " + milhar(N.valor) : ""), varia(N.vendas, A.vendas), true]].forEach((k, i) => kpi(d, 64 + i * (kw + 14), y + 14, kw, 172, String(k[0]), k[1], k[2], k[3]));
  T(d, "A semana em uma frase: ", 64, y + 212, { f: "b", s: 21, c: C.brc });
  T(d, K.funil, 64, y + 244, { s: 21, c: "#e8eef8", w: W - 128, h: 64 });

  y = pagina(d, 1, "O que fazer na próxima semana", "As decisões que os números desta semana apontam", rod);
  cartoes(d, y, R.passos);

  y = pagina(d, 2, "O funil da semana", "De cada etapa para a seguinte, quanta gente continua", rod);
  const et = [["mensagens enviadas", N.env, ""], ["responderam", N.resp, pct(N.resp, N.env) + " de quem recebeu"], ["receberam o site", N.site, pct(N.site, N.resp) + " de quem respondeu"], ["receberam o preço", N.preco, pct(N.preco, N.site) + " de quem viu o site"], ["fecharam", N.vendas, pct(N.vendas, N.preco) + " de quem recebeu o preço"]];
  const tons = ["#0c1f3d", "#163d7a", "#1a5fc0", "#257de0", "#008a17"], fw = 660, mx = Math.max(1, N.env);
  et.forEach(([r, v, sub], i) => { const bw = Math.max(215, fw * Math.pow(v / mx, 0.4)), yy = y + i * 80; caixa(d, MX, yy, bw, 66, tons[i], 10); T(d, milhar(v), MX + 22, yy + 2, { f: "b", s: 28, c: C.brc }); T(d, r, MX + 22, yy + 36, { s: 17, c: C.brc }); if (sub) T(d, sub, MX + bw + 18, yy + 20, { s: 20, c: C.tx2 }); });
  const lx = MX + 800, lw = LW - 800;
  mini(d, lx, y, lw, 120, N.vendas ? "1 a cada " + milhar(N.env / N.vendas) : "-", "mensagens vira uma venda", C.fundo, C.navy, 32);
  mini(d, lx, y + 134, lw, 120, N.vendas ? "1 a cada " + Math.round(N.preco / N.vendas) : "-", "preços enviados vira uma venda", C.fundo, C.navy, 32);
  mini(d, lx, y + 268, lw, 120, N.env ? "R$ " + (N.valor / N.env).toFixed(2).replace(".", ",") : "-", "de venda para cada mensagem enviada", C.fundo, C.navy, 32);
  concl(d, K.funil);

  y = pagina(d, 3, "As últimas 6 semanas", "Cada barra é uma semana, pela data da segunda-feira", rod);
  const tw3 = (LW - 68) / 3;
  [["% de resposta", (s) => s.taxa, (s) => s.env ? s.taxa.toFixed(1).replace(".", ",") + "%" : "-", C.az], ["Sites enviados", (s) => s.site, (s) => String(s.site), C.az], ["Vendas", (s) => s.vendas, (s) => String(s.vendas), C.bom]].forEach(([t, f, tx, cor], i) => {
    const x = MX + i * (tw3 + 34); h3(d, x, y, t);
    barras(d, x, y + 44, tw3, 360, R.semanas.map((s, j) => ({ r: s.r, v: f(s), txt: tx(s), dest: j === 5 })), cor, 15);
  });
  concl(d, K.semanas);

  y = pagina(d, 4, "Melhor horário para enviar", "Porcentagem de resposta conforme a hora em que a mensagem saiu", rod);
  if (!R.horas.length) vazio(d, y, "Sem envio registrado na semana.");
  else { const top = [...R.horas].filter((h) => !h.pouco).sort((a, b) => b.taxa - a.taxa).slice(0, 3).map((h) => h.k); barras(d, MX + 30, y, LW - 60, 410, R.horas.map((h) => ({ r: h.k + "h", v: h.pouco ? 0 : h.taxa, txt: h.pouco ? "poucos" : h.taxa.toFixed(1).replace(".", ",") + "%", dest: top.includes(h.k), apagado: h.pouco })), C.az, 19); }
  concl(d, K.horas);

  y = pagina(d, 5, "Quando os clientes respondem", "De todas as respostas da semana, quantas chegaram em cada hora", rod);
  if (!R.totResp) vazio(d, y, "Nenhuma resposta registrada na semana.");
  else { const top = [...R.respHora].sort((a, b) => b.n - a.n).slice(0, 4).map((h) => h.k); barras(d, MX + 30, y, LW - 60, 410, R.respHora.map((h) => ({ r: h.k + "h", v: 100 * h.n / R.totResp, txt: Math.round(100 * h.n / R.totResp) + "%", dest: top.includes(h.k) })), C.az, 19); }
  concl(d, K.respHora);

  y = pagina(d, 6, "Melhor dia da semana", "Porcentagem de resposta em cada dia", rod);
  const nd = ["", "Segunda", "Terça", "Quarta", "Quinta", "Sexta"], dOk = R.dias.filter((x) => !x.pouco).sort((a, b) => b.taxa - a.taxa);
  barras(d, MX, y, 700, 410, R.dias.map((x) => ({ r: nd[x.k], v: x.pouco ? 0 : x.taxa, txt: x.pouco ? "poucos" : x.taxa.toFixed(1).replace(".", ",") + "%", dest: dOk.slice(0, 2).some((o) => o.k === x.k), apagado: x.pouco })), C.az, 20);
  if (dOk.length >= 2) { mini(d, MX + 760, y + 40, LW - 760, 130, nd[dOk[0].k], "melhor dia: " + pct(dOk[0].resp, dOk[0].env) + " de resposta"); mini(d, MX + 760, y + 190, LW - 760, 130, nd[dOk[dOk.length - 1].k], "pior dia: " + pct(dOk[dOk.length - 1].resp, dOk[dOk.length - 1].env) + " de resposta"); }
  concl(d, K.dias);

  y = pagina(d, 7, "Onde a prospecção responde e vende", "Só entram estados e cidades com envio suficiente para comparar", rod);
  const half = (LW - 56) / 2;
  let yy = h3(d, MX, y, "% de resposta por estado");
  if (R.ufs.length) hbar(d, MX, yy, half, R.ufs.map((u, i) => ({ r: u.k + " (" + u.env + " envios)", v: u.taxa, txt: u.taxa.toFixed(1).replace(".", ",") + "%", dest: i < 2 })), C.az, 62); else T(d, "Ainda sem estado com envio suficiente.", MX, yy, { s: 20, c: C.tx2 });
  h3(d, MX + half + 56, y, "Vendas por estado"); if (N.vendas < 10) seloPouco(d, MX + half + 56 + larg(d, "Vendas por estado", "b", 23) + 14, y + 3);
  if (R.vendasUf.length) hbar(d, MX + half + 56, yy, half, R.vendasUf.map((u) => ({ r: u.k, v: u.n, txt: String(u.n) })), C.bom, 62); else T(d, "Nenhuma venda registrada na semana.", MX + half + 56, yy, { s: 20, c: C.tx2 });
  concl(d, K.ufs);

  y = pagina(d, 8, "Como foi cada WhatsApp", "", rod);
  const rhw = Math.max(26, Math.min(36, Math.floor(430 / Math.max(1, R.was.length + 1))));
  if (!R.was.length) vazio(d, y - 30, "Nenhum WhatsApp registrou envio na semana.");
  else tabela(d, MX, y - 36, LW, [{ t: "Número", w: 0.2 }, { t: "Enviadas", w: 0.1 }, { t: "Respostas", w: 0.1 }, { t: "", w: 0.24 }, { t: "% resposta", w: 0.11, b: 1 }, { t: "Sites", w: 0.07 }, { t: "Vendas", w: 0.07 }, { t: "Situação", w: 0.11 }],
    R.was.map((w) => ({ _alerta: w.alerta, c: [w.rot, w.env, w.resp, { barra: w.taxa / 30 }, w.taxa.toFixed(1).replace(".", ",") + "%", w.site, w.vendas, w.alerta ? "Atenção" : "Normal"] })), { fs: Math.min(19, rhw - 12), rh: rhw });
  concl(d, K.was);

  y = pagina(d, 9, "O follow-up está funcionando?", "Quantos clientes responderam depois de cada mensagem", rod);
  const F = R.follow;
  [["Quem recebeu o site", C.az, F.s1, F.s2], ["Quem recebeu o preço", C.lar, F.p1, F.p2]].forEach(([t, cor, a, b], i) => {
    const x = MX + i * (half + 56); caixa(d, x, y, half, 250, "#f7f9fc", 16); d.roundedRect(x + 26, y + 26, 16, 16, 4).fill(cor); T(d, t, x + 52, y + 18, { f: "b", s: 23, c: C.navy });
    [["1ª mensagem", a], ["2ª mensagem", b]].forEach(([r, o], j) => { const ly = y + 84 + j * 80; T(d, r, x + 26, ly + 8, { s: 19, c: C.tx2 }); d.roundedRect(x + 190, ly + 10, half - 430, 22, 6).fill("#e6ebf2"); if (o.env) d.roundedRect(x + 190, ly + 10, Math.max(6, (half - 430) * Math.min(1, o.resp / o.env * 3)), 22, 6).fill(cor); T(d, pct(o.resp, o.env), x + half - 220, ly - 4, { f: "b", s: 26 }); T(d, o.resp + " de " + o.env + " enviadas", x + half - 220, ly + 30, { s: 15, c: C.tx2 }); });
  });
  caixa(d, MX, y + 272, LW, 60, "#eaf3ff", 12); T(d, F.voltaram + (F.voltaram === 1 ? " cliente voltou" : " clientes voltaram") + " a responder depois de um follow-up nesta semana" + (F.vendas ? ", e " + F.vendas + " das " + N.vendas + " vendas passaram por follow-up." : "."), MX + 22, y + 288, { s: 21 });
  concl(d, K.follow);

  y = pagina(d, 10, "Perguntas e motivos de recusa", "Agrupado pela inteligência artificial a partir das conversas da semana", rod);
  const G = R.grupos;
  if (!G || (!(G.perguntas || []).length && !(G.recusas || []).length)) vazio(d, y, (R.textos.perguntas.length + R.textos.recusas.length) ? "Não foi possível agrupar as conversas desta vez. Os números das outras páginas não dependem disso." : "Nenhuma pergunta ou recusa registrada na semana.");
  else {
    yy = h3(d, MX, y, "Perguntas mais comuns"); if ((G.perguntas || []).length) hbar(d, MX, yy, half, G.perguntas.slice(0, 5).map((g) => ({ r: g.r, v: g.n, txt: String(g.n) })), C.az, 62);
    h3(d, MX + half + 56, y, "Motivos de recusa"); if ((G.recusas || []).length) hbar(d, MX + half + 56, yy, half, G.recusas.slice(0, 5).map((g) => ({ r: g.r, v: g.n, txt: String(g.n) })), C.cz, 62);
    const p0 = (G.perguntas || [])[0], r0 = (G.recusas || [])[0];
    concl(d, (p0 ? "A dúvida mais comum foi \"" + p0.r + "\" (" + p0.n + " vezes)." : "") + (r0 ? " A recusa mais comum foi \"" + r0.r + "\" (" + r0.n + ")." : ""));
  }

  y = pagina(d, 11, "Clientes quentes para chamar", "Receberam o preço e ainda não fecharam, do mais quente para o mais frio", rod);
  if (!R.quentes.length) vazio(d, y, "Nenhum cliente com preço enviado e sem decisão nos últimos dias.");
  else {
    const cab = 10;
    tabela(d, MX, y, LW, [{ t: "Cliente", w: 0.2, b: 1 }, { t: "Cidade", w: 0.24 }, { t: "Recebeu o preço", w: 0.16 }, { t: "Última conversa", w: 0.26 }, { t: "Temperatura", w: 0.14 }], R.quentes.slice(0, cab).map((q) => ({ c: [fone(q.n), q.lugar || "-", q.ha, q.txt, { pilula: q.temp, cor: COR_TEMP[q.temp] }] })), { rh: 38 });
    const qn = R.quentes.filter((q) => q.temp === "Quente").length;
    concl(d, R.quentes.length + " clientes receberam o preço e não fecharam; " + qn + (qn === 1 ? " continuou" : " continuaram") + " a conversa depois e " + (qn === 1 ? "é o mais próximo" : "são os mais próximos") + " de fechar." + (R.quentes.length > cab ? " A tabela mostra os " + cab + " primeiros." : ""));
  }

  y = pagina(d, 12, "Sugestões de resposta", "O termômetro para decidir quando ela pode responder sozinha", rod);
  const S = R.sug, mw = (LW - 40) / 3;
  T(d, "O que você fez com as " + S.total + " sugestões da semana", MX, y, { f: "b", s: 23, c: C.navy });
  [[S.ok, "enviadas com o seu ok, sem mudar nada"], [S.ed, "você reescreveu antes de enviar"], [S.ign, "ficaram sem resposta sua"]].forEach(([n, t], i) => mini(d, MX + i * (mw + 20), y + 50, mw, 170, String(n), t, C.fundo, C.navy, 54));
  concl(d, K.sug);
  d.end();
  return fim;
}

// PDF mínimo, sem dados, para conferir no ar que a biblioteca e as fontes carregam.
// ------------------------------------------------------------------ revisão sob pedido
// A inteligência artificial relê as conversas do dia e aponta o que o robô parece ter feito errado. Três apontamentos por página.
export async function pdfRevisao(R) {
  const { d, fim } = novoDoc();
  const titulo = porExtenso(R.dia), rod = "ES Soluções Digitais · Revisão da IA · " + titulo;
  const n = R.achados.length;
  let y = capa(d, "ES Soluções Digitais · Revisão da IA", titulo.charAt(0).toUpperCase() + titulo.slice(1).replace(/ de \d{4}$/, ""), "O que o robô fez hoje que parece errado", 56);
  const kw = (W - 128 - 2 * 24) / 3, ky = Math.max(y + 30, 300);
  const quadro = (i, valor, leg) => { const x = 64 + i * (kw + 24); d.roundedRect(x, ky, kw, 150, 16).fillOpacity(0.12).fill("#ffffff").fillOpacity(1); T(d, valor, x + 24, ky + 18, { f: "b", s: 58, c: C.brc }); T(d, leg, x + 24, ky + 92, { s: 18, c: "#c9d8ee", w: kw - 48, h: 58 }); };
  quadro(0, String(R.total), R.total === 1 ? "conversa com mensagem do cliente" : "conversas com mensagem do cliente");
  quadro(1, String(R.lidas), R.lidas < R.total ? "relidas pela IA (as mais importantes primeiro)" : "relidas pela IA");
  quadro(2, R.erro ? "-" : String(n), R.erro ? "a revisão não rodou" : n === 1 ? "ponto para conferir" : "pontos para conferir");
  T(d, R.erro ? "A revisão não saiu: " + R.erro + ". Peça de novo daqui a alguns minutos."
    : n ? "São apontamentos para você conferir, não certezas: a IA vê só o texto do cliente e o que o robô registrou que fez."
    : R.total ? "A IA não encontrou nada que pareça errado nas conversas de hoje." : "Nenhum cliente escreveu neste dia, então não havia o que reler.", 64, ky + 190, { s: 22, c: "#c9d8ee", w: W - 128, h: 70 });
  const POR = 3, ch = 168;
  for (let p = 0; p * POR < n; p++) {
    y = pagina(d, p + 1, "Pontos para conferir", "Cada quadro é uma conversa: o que o cliente escreveu, o que o robô fez e o que parece errado", rod);
    R.achados.slice(p * POR, p * POR + POR).forEach((a, i) => {
      const yy = y + i * (ch + 10), cx = MX + 24, meio = MX + LW * 0.46;
      caixa(d, MX, yy, LW, ch, C.fundo);
      d.rect(MX, yy + 14, 6, ch - 28).fill(C.ruim);
      T(d, fone(a.n), cx, yy + 14, { f: "b", s: 24, c: C.navy });
      T(d, a.rot, cx, yy + 48, { s: 15, c: C.tx2 });
      T(d, "CLIENTE ESCREVEU", cx, yy + 76, { f: "m", s: 13, c: C.tx2 });
      T(d, "\u201c" + a.fala + "\u201d", cx, yy + 96, { s: 17, c: C.tx, w: meio - cx - 30, h: 58 });
      T(d, "O QUE PARECE ERRADO", meio, yy + 14, { f: "m", s: 13, c: C.ruim });
      T(d, a.erro, meio, yy + 34, { f: "m", s: 18, c: C.tx, w: MX + LW - meio - 24, h: 58 });
      T(d, "O CERTO SERIA", meio, yy + 94, { f: "m", s: 13, c: C.bom });
      T(d, a.certo || "-", meio, yy + 112, { s: 17, c: C.tx, w: MX + LW - meio - 24, h: 52 });
    });
  }
  d.end();
  return fim;
}

// ------------------------------------------------------------------ lista da manhã
// "Com quem falar hoje": até 10 clientes, do mais quente para o menos. Quatro por página, sem capa (é para abrir e agir).
export async function pdfManha(R) {
  const { d, fim } = novoDoc();
  const titulo = porExtenso(R.dia), rod = "ES Soluções Digitais · Com quem falar hoje · " + titulo;
  const n = R.lista.length, POR = 4, ch = 124;
  const sub = n ? (R.ia ? "Escolhidos pela IA entre " + R.total + (R.total === 1 ? " conversa" : " conversas") + " dos últimos 7 dias, do mais quente para o menos"
    : "Em ordem por pontos (a IA não respondeu agora), entre " + R.total + (R.total === 1 ? " conversa" : " conversas") + " dos últimos 7 dias")
    : "Nenhuma conversa dos últimos 7 dias pede um contato seu hoje";
  for (let p = 0; p === 0 || p * POR < n; p++) {
    const y = pagina(d, p + 1, "Com quem falar hoje", sub, rod);
    if (!n) { caixa(d, MX, y, LW, 120, C.fundo); T(d, "Quando um cliente responder de verdade (pergunta, pedido de preço, pedido de ligação), ele aparece aqui na manhã seguinte.", MX + 24, y + 34, { s: 22, c: C.tx, w: LW - 48, h: 70 }); break; }
    R.lista.slice(p * POR, p * POR + POR).forEach((a, i) => {
      const yy = y + i * (ch + 10), pos = p * POR + i + 1, cx = MX + 92, meio = MX + LW * 0.44;
      caixa(d, MX, yy, LW, ch, C.fundo);
      T(d, String(pos), MX + 14, yy + 26, { f: "b", s: 48, c: pos <= 3 ? C.az : C.cz, w: 66, h: 60, a: "center" });
      T(d, fone(a.n), cx, yy + 12, { f: "b", s: 23, c: C.navy });
      T(d, a.rot + " · última mensagem " + a.quando, cx, yy + 44, { s: 14, c: C.tx2, w: meio - cx - 20, h: 20 });
      T(d, "\u201c" + a.fala + "\u201d", cx, yy + 66, { s: 16, c: C.tx, w: meio - cx - 24, h: 50 });
      T(d, "POR QUE HOJE", meio, yy + 12, { f: "m", s: 12, c: C.tx2 });
      T(d, a.motivo, meio, yy + 30, { f: "m", s: 17, c: C.tx, w: MX + LW - meio - 24, h: 52 });
      if (a.fazer) { T(d, "O QUE FAZER", meio, yy + 84, { f: "m", s: 12, c: C.bom }); T(d, a.fazer, meio + 104, yy + 81, { s: 16, c: C.tx, w: MX + LW - meio - 128, h: 26 }); }
    });
  }
  d.end();
  return fim;
}

export async function pdfTeste() {
  const { d, fim, proprias } = novoDoc();
  capa(d, "ES Soluções Digitais", "Teste do relatório", porExtenso(new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)));
  d.end();
  return { pdf: await fim, proprias };
}

// Peças usadas também pelo relatório diário do dono.
export { W, H, MX, LW, C, T, larg, cabe, caixa, pilula, pagina, concl, mini, hbar, tabela, novoDoc };
