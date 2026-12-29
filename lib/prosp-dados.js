// Números do Relatório de Prospecção (8h, grupo Financeiro). Só conta o que está registrado; o que não existe sai como "sem dado".
import { diaSP, horaSP, diaMais, diaSem, ddmm, fone, uteisEntre } from "./relatorio-dados.js";
import { META_MSG, util, uteisDoMes } from "./metas.js";

const cli = (n) => { const d = String(n || "").replace(/\D/g, "").replace(/^55/, ""); return d.slice(0, 2) + d.slice(-8); };
const sa = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const real = (e) => e.k === "resp" && e.c !== "automatica";
const corta = (t, n) => { t = String(t || "").replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
// Recusa e resposta automática que ficaram na fila de conversas paradas não são mensagem importante.
const RX_RECUSA = /\bnao (tenho|temos|quero|queremos|preciso|precisamos|possuo|possuimos)\b.{0,40}(interess|site|necess|momento)|sem interesse|\bnao,? obrigad|\bnao obrigad|agradec\w* .{0,40}\bmas\b|nao tenho mais|nao me (mande|envie)|pare de/;
const RX_AUTO = /agradec\w* (seu|o seu|o|sua|a sua|pel[oa])? ?(contato|mensagem)|agradec\w* seu contato|mensagem automatica|em breve (retorn|respond|entrar)|horario (de atendimento|comercial)|como (posso|podemos) (te |lhe |o )?ajudar|e um prazer receber|prezad[oa]|bem[- ]vind|aqui e [oa] (dr|dra|advogad)|voce entrou em contato|esta empresa (agora )?usa|nosso (expediente|horario)|comunicado|deixe (sua|seu)|para (melhor|agilizar|adiantar)/;
export function tipoDe(x, siteF) {
  const t = sa(x);
  if (siteF) return "site";
  if (!t || t === "(sem texto)") return "pergunta";
  if (RX_RECUSA.test(t) || (!t.includes("?") && /\bja (tenho|temos|possuo|possuimos|contamos|conto)\b/.test(t)) || (RX_AUTO.test(t) && !/\?.*(valor|preco|custa)/.test(t))) return "";
  if (/\b(fechar|contratar|vamos fazer|pode fazer o site|quero (o|um|esse|fazer)|tenho interesse|gostei.{0,30}(como|quero))\b/.test(t)) return "fechar";
  if (/\b(valor|valores|preco|custa|custo|quanto (e|fica|sai|cobra)|parcela|orcamento|investimento)\b/.test(t)) return "preco";
  if (/\b(lig(ar|a|ue|acao)|telefon\w*|reuniao|chamada|call|videochamada|meet|zoom)\b/.test(t)) return "ligacao";
  if (/^(pode|sim|claro|ok|manda|envia|quero|por favor|pode sim|pode mandar|pode enviar)\b.{0,25}$/.test(t)) return "site";
  return "pergunta";
}
const MOTIVOS = [["Já tem site", /\bja (tenho|temos|possuo|possuimos)\b|tem site|tenho site|temos site/], ["Já tem quem faça", /equipe|parceir|contamos com|conto com|agencia|alguem que|profissional/], ["Achou caro", /\bcaro\b|sem (verba|dinheiro|condic)|orcamento|valor alto/], ["Não é o momento", /momento|agora nao|mais pra frente|futuramente|depois/], ["Não tem interesse", /interess|obrigad|nao quero|nao preciso/]];

// Dia que o relatório da manhã resume: ontem, se alguém enviou; senão, o último dia útil.
export function diaBase(hoje, teve) { const o = diaMais(hoje, -1); if (util(o) || teve(o)) return o; let d = o; for (let i = 0; i < 10; i++) { d = diaMais(d, -1); if (util(d) || teve(d)) return d; } return o; }

export function dadosProspeccao({ ref, hoje, agora, eventos, eventosG = [], vendas = [], snapsPend, snapsRef, rot = {}, stats = {}, resultados = {}, donoUf = {}, vendasMes = null, fins = [] }) {
  const daEquipe = (n) => { const c = cli(n); return c.slice(0, 2) === "11" && fins.includes(c.slice(-4)); };
  const ev = eventos.filter((e) => !e.n || !daEquipe(e.n)).sort((a, b) => a.t - b.t), porCli = new Map(), porDiaE = {}, porDiaG = {}, emprestado = {};
  for (const e of ev) { if (e.n) { const k = cli(e.n); if (!porCli.has(k)) porCli.set(k, []); porCli.get(k).push(e); }
    if (e.k === "env") { const d = diaSP(e.t); porDiaE[d] = (porDiaE[d] || 0) + 1; const dono = donoUf[e.uf]; if (dono && dono !== "Eliel") { emprestado[dono] = emprestado[dono] || {}; emprestado[dono][d] = (emprestado[dono][d] || 0) + 1; } } }
  for (const e of eventosG) if (e.k === "env") { const d = diaSP(e.t); porDiaG[d] = (porDiaG[d] || 0) + 1; }
  const m = ref.slice(0, 7), ini = m + "-01", nd = (d) => Number((stats._ && stats._[d]) || 0);
  // o que o robô do dono envia em estado de outro vendedor é dele, não do vendedor
  const enviou = (v, d) => { const s = Math.max(0, Number(stats[v]?.[d] || 0) - Number(emprestado[v]?.[d] || 0)); return v === "Eliel" ? Math.max(s, porDiaE[d] || 0) : v === "Guilherme" ? Math.max(s, porDiaG[d] || 0) : s; };
  const intervalo = (a, b) => { const l = []; for (let d = a, i = 0; d <= b && i < 70; d = diaMais(d, 1), i++) l.push(d); return l; };
  const seg = (() => { let d = ref; while (diaSem(d) !== 1) d = diaMais(d, -1); return d; })(), semDias = Array.from({ length: 5 }, (_, i) => diaMais(seg, i)), mesTodo = uteisDoMes(m), mesDias = mesTodo.filter((d) => d <= ref);
  const pessoas = (lista, a, b) => new Set(lista.filter((e) => real(e) && diaSP(e.t) >= a && diaSP(e.t) <= b).map((e) => cli(e.n))).size;
  const nomes = Object.keys(META_MSG), equipe = nomes.map((n) => {
    const meta = META_MSG[n], res = resultados[n] || {}, soma = (a, b) => intervalo(a, b).reduce((s, d) => s + enviou(n, d), 0), somaR = (k, a, b) => intervalo(a, b).reduce((s, d) => s + Number(res[d]?.[k] || 0), 0);
    const mes = soma(ini, ref), util1 = semDias.filter((d) => d <= ref && util(d)).length;
    const lista = n === "Eliel" ? ev : n === "Guilherme" ? eventosG : null, rr = lista ? pessoas(lista, ini, ref) : somaR("retornos", ini, ref);
    const vm = vendasMes ? (vendasMes.find((v) => v.n === n)?.q || 0) : somaR("vendas", ini, ref);
    return { n, meta, dia: enviou(n, ref), pedD: Number(res[ref]?.solicitacoes || 0), sem: soma(seg, ref), semMeta: meta * util1, ant: soma(diaMais(seg, -7), diaMais(ref, -7)), semDias: semDias.map((d) => (d > ref ? null : enviou(n, d))), semUteis: util1,
      mes, mesDias: mesDias.map((d) => ({ d, v: enviou(n, d) })), bat: mesDias.filter((d) => enviou(n, d) >= meta).length, med: mesDias.length ? Math.round(mes / mesDias.length) : 0, falta: mesTodo.length > mesDias.length ? Math.max(0, Math.ceil((meta * mesTodo.length - mes) / (mesTodo.length - mesDias.length))) : null,
      resp: rr || (lista && lista.length ? 0 : null), ped: somaR("solicitacoes", ini, ref), vd: vm };
  });
  const rotulo = (wa) => rot[wa] || (snapsRef[wa] && snapsRef[wa].rot) || (snapsPend[wa] && snapsPend[wa].rot) || "final " + wa;
  const hist = (n) => porCli.get(cli(n)) || [], vendidos = new Set([...vendas.map((v) => cli(v.n)), ...ev.filter((e) => e.k === "venda").map((e) => cli(e.n))]);

  // mensagens importantes: o que ainda espera resposta do dono
  const imp = [], visto = new Set(), poe = (n, wa, x, t, siteF) => { const k = cli(n); if (!k || k.length < 10 || visto.has(k) || daEquipe(n) || vendidos.has(k) || (t && agora - t > 15 * 86400e3)) return; const h = hist(n), ur = [...h].reverse().find((e) => e.k === "resp"); if (ur && ur.t >= (t || 0) && (ur.c === "recusa" || (ur.c === "automatica" && !siteF))) return; if (h.some((e) => ["respDono", "sugOk", "sugEd"].includes(e.k) && e.t > (t || 0)) || (siteF && h.some((e) => e.k === "site" && e.t > t))) return; const tp = tipoDe(x, siteF); if (!tp || (tp === "preco" && h.some((e) => e.k === "preco" && e.t > (t || 0))) || (tp === "site" && h.some((e) => e.k === "site" && e.t > (t || 0)))) return; visto.add(k); imp.push({ tp, n: fone(n), rot: rotulo(wa), x: corta(x, 60) || (siteF ? "Pediu o site e o robô não montou" : "(sem texto)"), t: t || 0 }); };
  for (const e of ev.filter((e) => ["siteF", "precoF"].includes(e.k))) poe(e.n, e.wa, e.k === "siteF" ? "Pediu o site e o robô não conseguiu montar" : "Pediu o preço e o robô não conseguiu enviar", e.t, e.k === "siteF");
  for (const [wa, s] of Object.entries(snapsPend)) for (const p of s.pend || []) poe(p.n, wa, p.x, Number(p.em) || 0, false);
  for (const e of ev.filter((e) => e.k === "resp" && e.c === "mensagem" && agora - e.t < 3 * 86400e3)) poe(e.n, e.wa, e.x, e.t, false);
  const ord = { fechar: 0, preco: 1, ligacao: 2, site: 3, pergunta: 4 }; imp.sort((a, b) => ord[a.tp] - ord[b.tp] || b.t - a.t);
  const ha = (t) => { if (!t) return "-"; const h = (agora - t) / 3600e3; return h < 1 ? Math.max(1, Math.round(h * 60)) + " min" : h < 24 ? Math.round(h) + " h" : Math.round(h / 24) + (Math.round(h / 24) === 1 ? " dia" : " dias"); };
  for (const i of imp) i.ha = ha(i.t);

  // follow-up
  const fuD = ev.filter((e) => e.k === "fu" && diaSP(e.t) === ref), respondeu = (e) => { const h = hist(e.n), px = h.find((p) => p.k === "fu" && p.t > e.t); return h.some((o) => real(o) && o.t > e.t && (!px || o.t < px.t)); };
  const base = (n, fq) => { const e = [...hist(n)].reverse().find((x) => x.k === fq); return e ? uteisEntre(diaSP(e.t), hoje) : null; };
  const saem = []; for (const [wa, s] of Object.entries(snapsRef)) for (const f of s.fuAmanha || []) if (!daEquipe(f.n)) saem.push({ n: fone(f.n), fq: f.tipo, fn: f.fn, ha: base(f.n, f.tipo), rot: rotulo(wa) });
  const sumiu = [], jaS = new Set(); for (const e of [...ev].reverse()) { if (e.k !== "fu" || e.fn < 2 || jaS.has(cli(e.n))) continue; jaS.add(cli(e.n)); const u = uteisEntre(diaSP(e.t), hoje); if (u < 2 || u > 6 || vendidos.has(cli(e.n)) || hist(e.n).some((o) => o.t > e.t && (real(o) || o.k === "respDono"))) continue; sumiu.push({ n: fone(e.n), fq: e.fq || "site", ha: base(e.n, e.fq || "site"), rot: rotulo(e.wa) }); }
  const p1 = (a, b) => (a.fq === "preco" ? 0 : 1) - (b.fq === "preco" ? 0 : 1); saem.sort(p1); sumiu.sort(p1);
  const perf = [["Site, 1ª mensagem", "site", 1], ["Site, 2ª mensagem", "site", 2], ["Preço, 1ª mensagem", "preco", 1], ["Preço, 2ª mensagem", "preco", 2]].map(([t, fq, fn]) => { const l = ev.filter((e) => e.k === "fu" && e.fq === fq && (fn === 1 ? e.fn === 1 : e.fn >= 2)); return { t, n: l.length, r: l.filter(respondeu).length }; });
  const follow = { ontem: fuD.length, resp: fuD.filter(respondeu).length, saem, sumiu, perf };

  // cada WhatsApp no dia
  const doDia = ev.filter((e) => diaSP(e.t) === ref), was = [...new Set([...Object.keys(rot), ...Object.keys(snapsRef), ...doDia.map((e) => e.wa)])].filter(Boolean).sort((a, b) => rotulo(a).localeCompare(rotulo(b), "pt", { numeric: true })).map((wa) => {
    const l = doDia.filter((e) => e.wa === wa), s = snapsRef[wa], env = l.filter((e) => e.k === "env").length, resp = new Set(l.filter(real).map((e) => cli(e.n))).size, qtd = s && s.plano ? Number(s.plano.qtd) || 0 : 0;
    const sitw = !s && !l.length ? "ruim" : qtd ? (env >= qtd ? "ok" : env >= qtd * 0.8 ? "quase" : "ruim") : env ? "ok" : "sem";
    return { rot: rotulo(wa), env, resp, qtd, s: sitw, txt: !s && !l.length ? "Sem sinal no dia" : qtd && sitw === "ruim" ? (env ? "Parou no meio" : "Não enviou nada") : !qtd && !env ? "Sem envio no dia" : resp + (resp === 1 ? " resposta" : " respostas") };
  });

  // controle do dono no mês
  const doMes = ev.filter((e) => diaSP(e.t) >= ini && diaSP(e.t) <= ref), E = equipe[0], precos = new Map(); for (const e of ev) if (e.k === "preco") precos.set(cli(e.n), e);
  const parada = [...precos.entries()].filter(([k, e]) => !vendidos.has(k) && !porCli.get(k).some((o) => real(o) && o.t > e.t) && agora - e.t > 86400e3).length;
  const tempos = []; for (const h of porCli.values()) for (const e of h) if (e.k === "resp" && e.c === "mensagem" && diaSP(e.t) >= ini) { const r = h.find((o) => o.t > e.t && ["respDono", "sugOk", "sugEd"].includes(o.k)); if (r) tempos.push((r.t - e.t) / 60e3); } tempos.sort((a, b) => a - b);
  const grupo = (f, min) => { const g = new Map(); for (const h of porCli.values()) { const e = h.find((x) => x.k === "env"); if (!e) continue; const k = f(e); if (k === "" || k == null) continue; const o = g.get(k) || { k, n: 0, r: 0 }; o.n++; if (h.some((o2) => real(o2) && o2.t > e.t)) o.r++; g.set(k, o); } const l = [...g.values()].filter((o) => o.n >= min); return l.length >= 2 ? l.sort((a, b) => b.r / b.n - a.r / a.n)[0] : null; };
  const rec = ev.filter((e) => e.k === "resp" && e.c === "recusa"), mot = {}; for (const e of rec) { const t = sa(e.x), k = (MOTIVOS.find(([, r]) => r.test(t)) || ["Outro motivo"])[0]; mot[k] = (mot[k] || 0) + 1; } const mt = Object.entries(mot).sort((a, b) => b[1] - a[1])[0];
  const eu = { env: E.mes, resp: E.resp || 0, ped: E.ped, preco: new Set(doMes.filter((e) => e.k === "preco").map((e) => cli(e.n))).size, vd: E.vd, parada, tempo: tempos.length >= 5 ? tempos[Math.floor(tempos.length / 2)] : null, hora: grupo((e) => horaSP(e.t), 60), uf: grupo((e) => e.uf || "", 60), motivo: mt && rec.length >= 10 ? { t: mt[0], q: mt[1], n: rec.length } : null };
  return { ref, hoje, equipe, semDias, seg, mesDias, mesTodo: mesTodo.length, m, imp, follow, was, eu, temEv: ev.length > 0 };
}
