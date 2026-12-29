// Peças de desenho dos dois relatórios das 8h (Empresa e Prospecção): letra grande e cor em tudo.
import { W, H, MX, LW, C, T, larg, cabe, caixa, novoDoc } from "./relatorio-pdf.js";
export { W, H, MX, LW, C, T, larg, cabe, caixa, novoDoc };
export const S = { ok: "#0a8a48", quase: "#c97a00", ruim: "#cf3535", sem: "#6b7787" };
export const SC = { ok: "#e6f6ed", quase: "#fff2da", ruim: "#fdeaea", sem: "#eef1f5" };
export const AZC = "#8fc0ff";
// verde bateu, amarelo de 80% a 99%, vermelho abaixo de 80%; sem dado ou sem meta fica cinza
export const sit = (v, m) => (v == null || !m ? "sem" : v >= m ? "ok" : v >= m * 0.8 ? "quase" : "ruim");
export const mil = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
export const rs = (v) => (v < -0.5 ? "- " : "") + "R$ " + mil(Math.abs(v));
export const rs2 = (v) => { const [a, b] = Math.abs(v).toFixed(2).split("."); return (v < 0 ? "- " : "") + "R$ " + mil(Number(a)) + "," + b; };
export const pc = (a, b, c = 1) => (b ? (100 * a / b).toFixed(c).replace(".", ",") + "%" : "-");
export const pl = (n, um, varios) => n + " " + (n === 1 ? um : varios);
export const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const nomeMes = (m) => MESES[Number(m.slice(5, 7)) - 1];
// Texto numa linha só: diminui até o limite e, se ainda não couber, corta com reticências.
export function fit(d, t, x, y, w, s, o = {}) { const f = o.f || "b", min = o.min || 16; while (s > min && larg(d, t, f, s) > w) s -= 1; t = cabe(d, t, f, s, w); T(d, t, o.a === "right" ? x + w - larg(d, t, f, s) : o.a === "center" ? x + (w - larg(d, t, f, s)) / 2 : x, y, { f, s, c: o.c }); return s; }
export const meio = (d, t, x, y, w, s, o = {}) => fit(d, t, x, y, w, s, { ...o, a: "center" });
export const dir = (d, t, x, y, w, s, o = {}) => fit(d, t, x, y, w, s, { ...o, a: "right" });
export function escura(d, sup, tit, sub) {
  d.addPage({ size: [W, H], margin: 0 });
  const g = d.linearGradient(0, 0, W, H); g.stop(0, "#081429").stop(0.6, "#0f2c5c").stop(1, "#1b4f9c"); d.rect(0, 0, W, H).fill(g);
  T(d, sup, MX, 30, { f: "m", s: 17, c: AZC }); fit(d, tit, MX, 50, LW, 46, { c: "#fff" }); T(d, sub, MX, 112, { s: 22, c: "#c9d8ee" });
}
export function pag(d, n, tit, sub, st, selo, rod) {
  d.addPage({ size: [W, H], margin: 0 }); d.rect(0, 0, W, H).fill("#fff"); d.rect(0, 0, W, 12).fill(S[st]);
  let w = 0; if (selo) { w = larg(d, selo, "b", 24) + 44; caixa(d, W - MX - w, 44, w, 50, S[st], 25); T(d, selo, W - MX - w + 22, 51, { f: "b", s: 24, c: "#fff" }); }
  fit(d, tit, MX, 34, LW - w - 20, 44, { c: C.navy }); fit(d, sub, MX, 90, LW - w - 20, 21, { f: "r", c: C.tx2 });
  T(d, rod, MX, 690, { s: 14, c: "#9aa3af" }); dir(d, String(n), W - MX - 40, 690, 40, 14, { f: "r", min: 14, c: "#9aa3af" });
}
export const barra = (d, x, y, w, h, p, cor, fundo = "#dfe5ec") => { d.roundedRect(x, y, w, h, h / 2).fill(fundo); if (p > 0) d.roundedRect(x, y, Math.max(h, w * Math.min(1, p)), h, h / 2).fill(cor); };
export function frase(d, t, st = "sem", rot = "O QUE FAZER", y = 606) { caixa(d, MX, y, LW, 68, st === "sem" ? C.navy : S[st], 14); T(d, rot, MX + 24, y + 23, { f: "b", s: 17, c: "#fff" }); const x = MX + 48 + larg(d, rot, "b", 17); fit(d, t, x, y + 19, LW - (x - MX) - 20, 23, { c: "#fff" }); }
export const chapa = (d, x, y, w, h, op = 0.14, r = 14) => d.save().roundedRect(x, y, w, h, r).fillOpacity(op).fill("#fff").restore();
export function seta(d, x, y, a, b, s = 18) { if (!b) return; const p = Math.round(100 * (a / b - 1)), up = p >= 0, c = up ? S.ok : S.ruim, k = s * 0.62; if (up) d.polygon([x, y + s], [x + k, y + s], [x + k / 2, y + s - k]).fill(c); else d.polygon([x, y + s - k], [x + k, y + s - k], [x + k / 2, y + s]).fill(c); T(d, (up ? "+" : "") + p + "%", x + k + 6, y, { f: "b", s, c }); }
export const setaLarg = (d, a, b, s = 18) => { const p = Math.round(100 * (a / b - 1)); return s * 0.62 + 6 + larg(d, (p >= 0 ? "+" : "") + p + "%", "b", s); };
// Quadros coloridos lado a lado: [valor, legenda, situação]
export function quadros(d, l, y, h) { const w = (LW - 14 * (l.length - 1)) / l.length; l.forEach(([v, t, c], i) => { const x = MX + i * (w + 14); caixa(d, x, y, w, h, S[c], 16); fit(d, String(v), x + 20, y + 4, w - 36, 54, { c: "#fff" }); fit(d, t, x + 20, y + h - 32, w - 34, 20, { f: "m", c: "#fff" }); }); }
// "Resolver hoje": até 3 linhas numeradas [título, detalhe, situação]
export function resolver(d, l, y, passo = 70) {
  if (!l.length) { caixa(d, MX, y, LW, 62, "#fff", 14); T(d, "Nada urgente para hoje", MX + 24, y + 13, { f: "b", s: 26, c: S.ok }); return; }
  l.slice(0, 3).forEach(([t, s, z], i) => { const yy = y + i * passo; caixa(d, MX, yy, LW, 62, "#fff", 14); caixa(d, MX + 10, yy + 8, 46, 46, S[z], 23); meio(d, String(i + 1), MX + 10, yy + 14, 46, 24, { c: "#fff" }); const wt = Math.min(larg(d, t, "b", 26), 720); fit(d, t, MX + 74, yy + 13, 720, 26, { c: C.navy }); dir(d, s, MX + 94 + wt, yy + 18, LW - 114 - wt, 19, { f: "r", c: C.tx2 }); });
}
export function vazio(d, x, y, w, h, t, st = "ok") { caixa(d, x, y, w, h, SC[st], 14); fit(d, t, x + 24, y + h / 2 - 16, w - 48, 23, { f: "m", c: S[st] }); }
