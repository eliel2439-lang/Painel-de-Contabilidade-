// Contas do Relatório de Metas. Tudo sai das vendas lançadas no Gestão 360; a regra de cada número está ao lado dele.
import { diaMais, diaSem } from "./relatorio-dados.js";
const ult = (m) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate(), dd = (m, n) => m + "-" + String(n).padStart(2, "0"), mesAnt = (m) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 2, 1)).toISOString().slice(0, 7);
export const arr = (v) => Math.round(v - 1e-6);

export function contas(M, hojeReal, pedidos = {}) {
  const antes = hojeReal.slice(0, 7) < M.inicio, m = M.m, hoje = antes ? m + "-01" : hojeReal, P = M.planos[m];
  if (!P) return { semPlano: true, m, hoje: hojeReal };
  const D = ult(m), h = +hoje.slice(8), ontem = diaMais(hoje, -1), pass = h - 1, rest = D - pass, meta = P.meta;
  // vendas do mês até ontem; a mensalidade da Adorada entra no dia 28
  const doMes = (mm, ate) => { const l = M.vendas.filter((v) => v.d.slice(0, 7) === mm && v.d <= ate).map((v) => ({ ...v })), f = dd(mm, M.fixa.dia); if (f <= ate && mm >= M.inicio) l.push({ d: f, n: M.fixa.nome, v: M.fixa.valor, quem: "", fixa: true, ps: M.fixa.pagos.filter((p) => p.c === mm || p.d.slice(0, 7) === mm).slice(0, 1) }); return l; };
  const L = antes ? [] : doMes(m, ontem), som = (l) => Math.round(l.reduce((a, v) => a + v.v, 0) * 100) / 100, no = (l, a, b) => som(l.filter((v) => +v.d.slice(8) >= a && +v.d.slice(8) <= b));
  const vendido = som(L), falta = Math.max(0, meta - vendido);
  // valor médio de uma venda no plano: 60% a 599 e 40% a 699
  const medio = 0.6 * 599 + 0.4 * 699, qtas = (v) => (v <= 0.5 ? 0 : v <= 599 ? 1 : Math.ceil(v / medio - 1e-6));
  // meta de um período = o que faltava no começo dele ÷ dias que restavam no mês × dias do período
  const per = (l, mt, dm, a, b) => { const f = Math.max(0, mt - no(l, 1, a - 1)); return f / (dm - a + 1) * (b - a + 1); };
  const dias = []; for (let i = 1; i <= D; i++) { const mt = i <= h ? per(L, meta, D, i, i) : null, v = i < h ? no(L, i, i) : null; dias.push({ i, meta: mt, v, bateu: i < h ? v + 0.5 >= mt : null }); }
  const metaHoje = dias[h - 1].meta;
  let on = null;
  if (h > 1) on = { d: ontem, ...dias[h - 2] };
  else if (!antes && M.planos[mesAnt(m)]) { const a = mesAnt(m), l = doMes(a, ontem), da = ult(a), mt = per(l, M.planos[a].meta, da, da, da), v = no(l, da, da); on = { d: ontem, meta: mt, v, bateu: v + 0.5 >= mt }; }
  const faixa = (a, b) => { const mt = per(L, meta, D, a, b), v = no(L, a, pass); return { a, b, meta: mt, v, falta: Math.max(0, mt - v), dias: b - pass, qtd: qtas(mt - v), atras: v < mt * (pass - a + 1) / (b - a + 1) - 0.5 }; };
  // semana de segunda a domingo, dentro do mês; quinzena de 1 a 15 e de 16 ao fim
  const ds = (i) => (diaSem(dd(m, i)) + 6) % 7, sa = Math.max(1, h - ds(h)), sb = Math.min(D, h + 6 - ds(h)), S = faixa(sa, sb), Q = h <= 15 ? faixa(1, 15) : faixa(16, D);
  const semanas = []; for (let a = 1; a <= D;) { const b = Math.min(D, a + 6 - ds(a)), ini = a <= h; semanas.push({ a, b, v: ini ? no(L, a, Math.min(b, pass)) : null, meta: ini ? per(L, meta, D, a, b) : falta / rest * (b - a + 1), st: b < h ? (no(L, a, b) + 0.5 >= per(L, meta, D, a, b) ? "ok" : "ruim") : ini ? "and" : "vai" }); a = b + 1; }
  // quem tem que vender: a parte da meta da pessoa até o fim do período, menos o que ela já vendeu
  const gente = M.equipe.map((n) => { const l = L.filter((v) => v.quem === n), q = P.qtd[n] || 0, f = Math.max(0, q - l.length), ate = (b) => Math.max(0, Math.min(f, Math.round(q * b / D) - l.length)), pr = pass ? Math.floor(l.length / pass * D + 1e-9) : null, h1 = pedidos[n];
    return { n, preco: M.preco[n], q, tem: l.length, v: som(l), falta: f, semana: ate(sb), quinz: ate(Q.b), proj: pr, pedidos: f && h1 && h1.vendas >= 1 && h1.pedidos ? Math.round(f * h1.pedidos / h1.vendas) : null }; });
  // se a conta em dinheiro pedir mais vendas do que a soma das partes, a diferença é do dono
  { const f = S.qtd - gente.reduce((a, g) => a + g.semana, 0); if (f > 0) gente[0].semana += Math.max(0, Math.min(f, gente[0].falta - gente[0].semana)); }
  const outros = L.filter((v) => !v.fixa && !M.equipe.includes(v.quem)), quem = (k, n) => { const l = gente.map((g) => ({ n: g.n, q: g[k] })), s = l.reduce((a, g) => a + g.q, 0); if (s < n) l[0].q += n - s; return l.filter((g) => g.q > 0); };
  const ritmo = pass ? vendido / pass : null, proj = ritmo == null ? null : ritmo * D, nd = ritmo ? Math.ceil(meta / ritmo - 1e-9) : null, devia = meta * pass / D;
  let bate = null; if (falta <= 0.5) { let s = 0; for (const v of [...L].sort((a, b) => a.d.localeCompare(b.d))) { s += v.v; if (s + 0.5 >= meta) { bate = v.d; break; } } } else if (nd) bate = diaMais(m + "-01", nd - 1);
  const atraso = nd && falta > 0.5 && nd > D ? nd - D : 0, atras = Math.max(0, devia - vendido), noPrazo = Math.max(1, Math.min(qtas(falta) || 1, Math.ceil((meta * h / D - vendido) / 599 - 1e-6)));
  const depois = (soma, dia) => (dia >= D ? null : Math.max(0, falta - soma) / (D - dia)), vSem = quem("semana", S.qtd).reduce((a, g) => a + g.q * M.preco[g.n], 0), pxA = sb + 1, pxB = Math.min(D, sb + 7);
  const pagou = som(L.flatMap((v) => (v.ps || []).filter((p) => p.d <= ontem)).map((p) => ({ v: p.v })));
  const tri = M.trimestre.map((x) => { const p = M.planos[x], v = x < m ? som(doMes(x, dd(x, ult(x)))) : x === m ? vendido : 0; return { m: x, meta: p ? p.meta : null, v, falta: p ? Math.max(0, p.meta - v) : null, proj: x === m ? proj : null, st: x < m ? "fechou" : x === m ? "agora" : "vai" }; });
  return { antes, hojeReal, m, hoje, h, D, pass, rest, meta, vendido, falta, qtd: qtas(falta), metaHoje, qHoje: qtas(metaHoje), on, S, Q, semanas, dias, gente, outros, quemSem: quem("semana", S.qtd), quemQz: quem("quinz", Q.qtd), ritmo, proj, bate, atraso, atras, devia, noPrazo, bateu: dias.filter((d) => d.bateu === true).length, nao: dias.filter((d) => d.bateu === false).length,
    am: { sim: depois(599 * Math.max(1, qtas(metaHoje)), h), nao: depois(0, h) }, sem: { sim: sb < D ? depois(vSem, sb) * (pxB - pxA + 1) : null, nao: sb < D ? depois(0, sb) * (pxB - pxA + 1) : null }, qz: { sim: Math.max(0, falta - Q.qtd * 599), nao: falta }, pagou, plano: P, tri, fixa: M.fixa, linha: L };
}
