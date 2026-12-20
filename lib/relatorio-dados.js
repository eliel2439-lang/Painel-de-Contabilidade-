// Relatórios da extensão ES Avisos: junta os eventos dos WhatsApps em números prontos para o PDF.
// Só leitura e conta; nenhuma frase aqui é escrita por inteligência artificial (as conclusões saem de regras fixas).
export const diaSP = (t) => new Date(Number(t) - 3 * 3600e3).toISOString().slice(0, 10);
export const horaSP = (t) => new Date(Number(t) - 3 * 3600e3).getUTCHours();
export const hhmm = (t) => new Date(Number(t) - 3 * 3600e3).toISOString().slice(11, 16);
export const diaMais = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 86400e3).toISOString().slice(0, 10);
export const diaSem = (d) => new Date(d + "T12:00:00Z").getUTCDay();
export const ehUtil = (d) => { const s = diaSem(d); return s >= 1 && s <= 5; };
export const ddmm = (d) => d.slice(8, 10) + "/" + d.slice(5, 7);
const NOMES_DIA = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const porExtenso = (d) => NOMES_DIA[diaSem(d)] + ", " + Number(d.slice(8, 10)) + " de " + MESES[Number(d.slice(5, 7)) - 1] + " de " + d.slice(0, 4);
export const uteisEntre = (a, b) => { let n = 0, d = a; for (let i = 0; i < 120 && d < b; i++) { d = diaMais(d, 1); if (ehUtil(d)) n++; } return n; };
export const proxUtil = (d) => { let x = diaMais(d, 1); while (!ehUtil(x)) x = diaMais(x, 1); return x; };
export const fone = (n) => { const d = String(n || "").replace(/\D/g, ""); return d.startsWith("55") && d.length >= 12 ? "(" + d.slice(2, 4) + ") " + d.slice(4, -4) + "-" + d.slice(-4) : d ? "+" + d : ""; };
export const pct = (a, b, casas = 1) => b ? (100 * a / b).toFixed(casas).replace(".", ",") + "%" : "0%";
export const milhar = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const cli = (n) => { const d = String(n || "").replace(/\D/g, ""); return d.replace(/^55/, "").slice(0, 2) + d.slice(-8); };
const RX_LIGAR = /\b(lig(ar|a|ue|acao)|telefon\w*|reuni\w*|chamada|call|me chama|videochamada|meet|zoom)\b/i;
const semAcento = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const ehLigacao = (x) => RX_LIGAR.test(semAcento(x));
const real = (e) => e.k === "resp" && e.c !== "automatica";
const corta = (t, n) => { t = String(t || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
const DDD_UF = { 11: "SP", 12: "SP", 13: "SP", 14: "SP", 15: "SP", 16: "SP", 17: "SP", 18: "SP", 19: "SP", 21: "RJ", 22: "RJ", 24: "RJ", 27: "ES", 28: "ES", 31: "MG", 32: "MG", 33: "MG", 34: "MG", 35: "MG", 37: "MG", 38: "MG", 41: "PR", 42: "PR", 43: "PR", 44: "PR", 45: "PR", 46: "PR", 47: "SC", 48: "SC", 49: "SC", 51: "RS", 53: "RS", 54: "RS", 55: "RS", 61: "DF", 62: "GO", 64: "GO", 63: "TO", 65: "MT", 66: "MT", 67: "MS", 68: "AC", 69: "RO", 71: "BA", 73: "BA", 74: "BA", 75: "BA", 77: "BA", 79: "SE", 81: "PE", 87: "PE", 82: "AL", 83: "PB", 84: "RN", 85: "CE", 88: "CE", 86: "PI", 89: "PI", 91: "PA", 93: "PA", 94: "PA", 92: "AM", 97: "AM", 95: "RR", 96: "AP", 98: "MA", 99: "MA" };
const ufDoNumero = (n) => DDD_UF[Number(String(n || "").replace(/\D/g, "").replace(/^55/, "").slice(0, 2))] || "";

// Índices comuns: por cliente, o envio de prospecção, o que recebeu e o que respondeu, em ordem de tempo.
function indice(eventos, vendas) {
  const porCli = new Map();
  for (const e of [...eventos].sort((a, b) => a.t - b.t)) {
    if (!e.n) continue;
    const k = cli(e.n);
    if (!porCli.has(k)) porCli.set(k, []);
    porCli.get(k).push(e);
  }
  const vend = new Map();
  for (const v of vendas || []) vend.set(cli(v.n), v);
  const onde = (n) => { const l = porCli.get(cli(n)) || []; const env = l.find((e) => e.k === "env"); return { uf: (env && env.uf) || ufDoNumero(n), cid: (env && env.cid) || "", wa: env ? env.wa : (l[0] && l[0].wa) || "" }; };
  return { porCli, vend, onde, de: (n) => porCli.get(cli(n)) || [] };
}
const rotuloWa = (snaps, wa) => (snaps && snaps[wa] && snaps[wa].rot) || (snaps && snaps._rot && snaps._rot[wa]) || ("final " + wa);
// "_rot" (nomes guardados dos WhatsApps) vai como propriedade escondida: não entra nas listas de WhatsApps do dia.
export const comRotulos = (snaps, rot) => { const o = Object.assign({}, snaps || {}); Object.defineProperty(o, "_rot", { value: rot || {}, enumerable: false }); return o; };
const lugar = (o) => o.cid ? o.cid + (o.uf ? " - " + o.uf : "") : (o.uf || "");

// O que o cliente fez depois de receber o site ou o preço (olhando as respostas posteriores).
function depois(lista, t, tipo) {
  const r = lista.filter((e) => real(e) && e.t > t);
  if (!r.length) return { txt: "Sem resposta", calado: true };
  const u = r[r.length - 1];
  if (r.some((e) => e.c === "recusa")) return { txt: "Sem interesse", recusa: true };
  if (r.some((e) => ehLigacao(e.x))) return { txt: "Pediu ligação", quente: true };
  if (tipo === "site" && r.some((e) => e.c === "preco" || e.pr)) return { txt: "Pediu o preço", quente: true };
  if (r.some((e) => e.ia === "pergunta")) return { txt: "Fez pergunta", quente: true };
  if (u.ia === "adiamento" || u.c === "adiar") return { txt: "Vai analisar" };
  return { txt: "Respondeu" };
}

export function agregaDia({ dia, eventos, vendas, snaps }) {
  const ix = indice(eventos, vendas);
  const doDia = eventos.filter((e) => diaSP(e.t) === dia);
  const conta = (lista, f) => lista.filter(f).length;
  const numeros = (lista) => ({
    env: conta(lista, (e) => e.k === "env"), resp: conta(lista, real), site: conta(lista, (e) => e.k === "site"),
    preco: conta(lista, (e) => e.k === "preco"), fu: conta(lista, (e) => e.k === "fu"), fuResp: conta(lista, (e) => real(e) && e.fq && e.fn >= 1),
  });
  const N = numeros(doDia);
  const vendasDia = (vendas || []).filter((v) => v.dia === dia);
  N.vendas = vendasDia.length; N.valor = vendasDia.reduce((s, v) => s + (v.v || 0), 0);
  // média dos últimos dias úteis com envio (até 10)
  const porDia = new Map();
  for (const e of eventos) { const d = diaSP(e.t); if (d < dia) { if (!porDia.has(d)) porDia.set(d, []); porDia.get(d).push(e); } }
  const base = [...porDia.keys()].filter((d) => ehUtil(d) && porDia.get(d).some((e) => e.k === "env")).sort().slice(-10);
  const M = { dias: base.length };
  for (const k of ["env", "resp", "site", "preco", "fu"]) M[k] = base.length ? Math.round(base.reduce((s, d) => s + numeros(porDia.get(d))[k], 0) / base.length) : null;
  M.vendas = base.length ? Math.round((vendas || []).filter((v) => base.includes(v.dia)).length / base.length) : null;

  // em aberto
  const abertos = [];
  const visto = new Set();
  for (const [wa, s] of Object.entries(snaps || {})) for (const p of (s.pend || [])) {
    const n = String(p.n || "").replace(/\D/g, ""); if (!n || visto.has(cli(n))) continue; visto.add(cli(n));
    abertos.push({ tipo: ehLigacao(p.x) ? "Ligação" : "Pergunta", n, wa, txt: corta(p.x, 62) || "(sem texto)", t: p.em || 0 });
  }
  for (const e of doDia.filter((e) => e.k === "siteF")) {
    if (ix.de(e.n).some((o) => o.k === "site" && o.t > e.t) || visto.has(cli(e.n))) continue; visto.add(cli(e.n));
    abertos.push({ tipo: "Site", n: e.n, wa: e.wa, txt: "Pediu o site e o robô não conseguiu montar", t: e.t });
  }
  for (const e of doDia.filter((e) => e.k === "sug")) {
    if (ix.de(e.n).some((o) => ["sugOk", "sugEd", "respDono"].includes(o.k) && o.t > e.t)) continue;
    const ja = abertos.find((a) => cli(a.n) === cli(e.n));
    if (ja) { if (ja.tipo === "Pergunta") { ja.tipo = "Sugestão"; ja.txt = "Sugestão pronta, sem o seu ok: " + ja.txt; } continue; }
    visto.add(cli(e.n));
    abertos.push({ tipo: "Sugestão", n: e.n, wa: e.wa, txt: "Sugestão de resposta pronta, sem o seu ok", t: e.t });
  }
  const ordem = { "Ligação": 0, "Pergunta": 1, "Site": 2, "Sugestão": 3 };
  abertos.sort((a, b) => ordem[a.tipo] - ordem[b.tipo] || a.t - b.t);
  for (const a of abertos) { a.txt = corta(a.txt, 62); a.desde = a.t ? (diaSP(a.t) === dia ? hhmm(a.t) : ddmm(diaSP(a.t))) : ""; a.rot = rotuloWa(snaps, a.wa); }

  const linhaCli = (e, tipo) => { const o = ix.onde(e.n); const d = depois(ix.de(e.n), e.t, tipo); return { n: e.n, lugar: lugar(o), rot: rotuloWa(snaps, e.wa), depois: d.txt, d }; };
  const precoHoje = doDia.filter((e) => e.k === "preco").map((e) => linhaCli(e, "preco"));
  const siteHoje = doDia.filter((e) => e.k === "site").map((e) => linhaCli(e, "site"));

  // follow-up
  const fuHoje = doDia.filter((e) => e.k === "fu");
  const quadro = (l) => ({ s1: conta(l, (e) => (e.fq || e.tipo) === "site" && e.fn === 1), s2: conta(l, (e) => (e.fq || e.tipo) === "site" && e.fn >= 2), p1: conta(l, (e) => (e.fq || e.tipo) === "preco" && e.fn === 1), p2: conta(l, (e) => (e.fq || e.tipo) === "preco" && e.fn >= 2) });
  const fuResp = doDia.filter((e) => real(e) && e.fq && e.fn >= 1).map((e) => ({ n: e.n, txt: corta(e.x, 30) || "Respondeu" }));
  const amanhaLista = [];
  for (const [wa, s] of Object.entries(snaps || {})) for (const f of (s.fuAmanha || [])) amanhaLista.push({ n: f.n, fq: f.tipo, fn: f.fn, wa });
  const saindo = [];
  for (const e of eventos) {
    if (e.k !== "fu" || e.fn < 2 || !ehUtil(dia) || uteisEntre(diaSP(e.t), dia) !== 2) continue;
    if (ix.de(e.n).some((o) => real(o) && o.t > e.t) || ix.vend.has(cli(e.n))) continue;
    saindo.push({ n: e.n, txt: e.fq === "preco" ? "Recebeu o preço" : "Recebeu o site" });
  }
  const follow = { hoje: Object.assign({ total: fuHoje.length, resp: fuResp.length, quem: fuResp }, quadro(fuHoje)),
    amanha: Object.assign({ total: amanhaLista.length, lista: amanhaLista }, quadro(amanhaLista)), saindo };

  // clientes quentes na fila (pediram o preço nos últimos 10 dias úteis, sem venda e sem recusa)
  const quentes = [];
  for (const [k, l] of ix.porCli) {
    const p = [...l].reverse().find((e) => e.k === "preco"); if (!p || diaSP(p.t) > dia || uteisEntre(diaSP(p.t), dia) > 10 || ix.vend.has(k)) continue;
    const d = depois(l, p.t, "preco"); if (d.recusa) continue;
    quentes.push({ n: p.n, t: p.t, d });
  }

  // cada WhatsApp
  const was = [...new Set([...Object.keys(snaps || {}), ...doDia.map((e) => e.wa)])].filter(Boolean).sort((a, b) => rotuloWa(snaps, a).localeCompare(rotuloWa(snaps, b), "pt", { numeric: true }));
  const problemas = [];
  const porWa = was.map((wa) => {
    const l = doDia.filter((e) => e.wa === wa), s = (snaps || {})[wa], n = numeros(l);
    let sit = "Normal", alerta = false;
    const lim = s && s.limite != null ? Number(s.limite) : null;
    if (!s) { sit = "Sem sinal hoje"; alerta = true; problemas.push(rotuloWa(snaps, wa) + ": não deu sinal hoje. O Chrome pode estar fechado ou o WhatsApp desconectado."); }
    else if (s.plano && s.plano.parado) { sit = "Envio parado"; alerta = true; problemas.push(rotuloWa(snaps, wa) + ": o envio parou" + (s.plano.motivo ? " (" + corta(s.plano.motivo, 50) + ")" : "") + ". Enviou " + n.env + " de " + (s.plano.qtd || lim || "?") + "."); }
    else if (s.plano && s.plano.qtd && n.env < s.plano.qtd && !s.plano.terminado) { sit = "Enviou " + n.env + " de " + s.plano.qtd; alerta = n.env < s.plano.qtd * 0.8; if (alerta) problemas.push(rotuloWa(snaps, wa) + ": enviou " + n.env + " das " + s.plano.qtd + " mensagens do plano."); }
    return { wa, rot: rotuloWa(snaps, wa), env: n.env, lim, resp: n.resp, site: n.site, preco: n.preco, sit, alerta };
  });
  const semSite = abertos.filter((a) => a.tipo === "Site").length;
  if (semSite) problemas.push("Robô do site: não montou " + semSite + " prévia" + (semSite > 1 ? "s" : "") + " (está na lista de abertos).");
  const limiteTotal = porWa.reduce((s, w) => s + (w.lim || 0), 0);

  // leitura do dia (regra fixa)
  const taxa = N.env ? N.resp / N.env : 0, taxaM = M.env ? M.resp / M.env : 0;
  let leitura;
  if (!N.env && !N.resp) leitura = "sem envio de prospecção hoje.";
  else if (!M.dias) leitura = "primeiro dia com registro; ainda não há média para comparar.";
  else {
    const nivel = taxaM && taxa > taxaM * 1.2 ? "dia bom" : taxaM && taxa < taxaM * 0.8 ? "dia fraco" : "dia normal";
    leitura = nivel + (N.vendas ? ", com " + N.vendas + " venda" + (N.vendas > 1 ? "s" : "") : "") + ". " + N.resp + " respostas de clientes para " + N.env + " mensagens enviadas; na média são " + M.resp + " para " + M.env + ".";
    if (M.env && N.env < M.env * 0.95) leitura += " O envio ficou " + (M.env - N.env) + " abaixo da média.";
  }

  // plano para amanhã (regra fixa, do mais perto de fechar para o mais longe)
  const plano = [];
  const lig = abertos.filter((a) => a.tipo === "Ligação");
  for (const a of lig.slice(0, 2)) plano.push({ t: "Retornar o pedido de ligação", p: fone(a.n) + " · " + a.rot + ". " + a.txt, s: ix.de(a.n).some((e) => e.k === "preco") ? "Já recebeu o preço" : "Pediu contato por voz" });
  const perg = abertos.filter((a) => a.tipo === "Pergunta");
  if (perg.length) plano.push({ t: "Responder " + perg.length + " conversa" + (perg.length > 1 ? "s" : "") + " parada" + (perg.length > 1 ? "s" : ""), p: "Comece por " + fone(perg[0].n) + ": " + perg[0].txt, s: "A mais antiga está parada desde " + perg[0].desde });
  if (quentes.length) plano.push({ t: "Chamar os clientes quentes", p: quentes.length + " pediram o preço e ainda não fecharam. " + quentes.filter((q) => q.d.quente).length + " continuaram a conversa.", s: "É onde está a venda mais próxima" });
  if (saindo.length) plano.push({ t: "Falar com " + saindo.length + " que sa" + (saindo.length > 1 ? "em" : "i") + " da fila", p: "Receberam a 2ª mensagem e não responderam. O automático para aqui.", s: "Última chance de um áudio ou mensagem sua" });
  const sugs = abertos.filter((a) => a.tipo === "Sugestão");
  if (sugs.length) plano.push({ t: "Dar ok em " + sugs.length + " sugest" + (sugs.length > 1 ? "ões" : "ão"), p: "Respostas prontas esperando no grupo.", s: "Os clientes aguardam desde " + sugs[0].desde });
  if (problemas.length) plano.push({ t: "Resolver " + problemas.length + " problema" + (problemas.length > 1 ? "s" : ""), p: corta(problemas[0], 110), s: "Detalhe na última página" });
  if (!plano.length) plano.push({ t: "Nada parado", p: "Nenhuma conversa ficou esperando você hoje.", s: "Dia limpo" });

  // O que não virou aviso no grupo: recusa, resposta automática e mensagem sem pedido. O dono confere aqui se algo passou errado.
  const MOT = { recusa: "Sem interesse", automatica: "Resposta automática", quieto: "Sem pedido" };
  const quietos = doDia.filter((e) => e.k === "resp" && MOT[e.c] && e.x).sort((a, b) => (a.c === "quieto" ? 0 : a.c === "recusa" ? 1 : 2) - (b.c === "quieto" ? 0 : b.c === "recusa" ? 1 : 2) || b.t - a.t)
    .map((e) => ({ n: e.n, rot: rotuloWa(snaps, e.wa), motivo: MOT[e.c], x: corta(String(e.x).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, "").replace(/Reagiu com\s+a:/, "Reagiu a:"), 110) }));
  return { tipo: "dia", dia, titulo: porExtenso(dia), N, M, leitura, abertos, precoHoje, siteHoje, follow, quentes, porWa, problemas, quietos, plano: plano.slice(0, 6),
    amanha: { dia: proxUtil(dia), limite: limiteTotal, fu: follow.amanha.total, quentes: quentes.length }, vendasDia: vendasDia.map((v) => ({ n: v.n, v: v.v, sv: v.sv, lugar: lugar(ix.onde(v.n)) })),
    precisam: { perg: perg.length, lig: lig.length, site: semSite, sug: sugs.length }, temSnap: Object.keys(snaps || {}).length > 0 };
}

// Semana de segunda a sexta que contém o dia.
export function semanaDe(dia) { let seg = dia; while (diaSem(seg) !== 1) seg = diaMais(seg, -1); return { de: seg, ate: diaMais(seg, 4) }; }

export function agregaSemana({ de, ate, eventos, vendas, snaps, grupos }) {
  const ix = indice(eventos, vendas);
  const dentro = (d, a, b) => d >= a && d <= b;
  // para cada envio: a primeira resposta de verdade depois dele
  const envios = eventos.filter((e) => e.k === "env").map((e) => {
    const r = ix.de(e.n).find((o) => real(o) && o.t > e.t);
    return { e, dia: diaSP(e.t), resp: r || null, venda: ix.vend.get(cli(e.n)) || null };
  });
  const numeros = (a, b) => {
    const env = envios.filter((x) => dentro(x.dia, a, b));
    const ev = eventos.filter((e) => dentro(diaSP(e.t), a, b));
    const vd = (vendas || []).filter((v) => dentro(v.dia, a, b));
    return { env: env.length, resp: env.filter((x) => x.resp).length, site: ev.filter((e) => e.k === "site").length, preco: ev.filter((e) => e.k === "preco").length, vendas: vd.length, valor: vd.reduce((s, v) => s + (v.v || 0), 0) };
  };
  const N = numeros(de, ate), A = numeros(diaMais(de, -7), diaMais(ate, -7));
  const semanas = []; for (let i = 5; i >= 0; i--) { const a = diaMais(de, -7 * i), n = numeros(a, diaMais(a, 4)); semanas.push({ r: ddmm(a), env: n.env, taxa: n.env ? 100 * n.resp / n.env : 0, site: n.site, vendas: n.vendas }); }
  const daSemana = envios.filter((x) => dentro(x.dia, de, ate));
  const grupo = (lista, chave, min) => {
    const m = new Map();
    for (const x of lista) { const k = chave(x); if (k === "" || k == null) continue; if (!m.has(k)) m.set(k, { k, env: 0, resp: 0, vendas: 0 }); const g = m.get(k); g.env++; if (x.resp) g.resp++; if (x.venda && dentro(x.venda.dia, de, ate)) g.vendas++; }
    return [...m.values()].map((g) => Object.assign(g, { taxa: g.env ? 100 * g.resp / g.env : 0, pouco: g.env < min }));
  };
  const horas = grupo(daSemana, (x) => horaSP(x.e.t), 20).sort((a, b) => a.k - b.k);
  const gd = grupo(daSemana, (x) => diaSem(x.dia), 30);
  const dias = [1, 2, 3, 4, 5].map((d) => gd.find((g) => g.k === d) || { k: d, env: 0, resp: 0, taxa: 0, vendas: 0, pouco: true });
  const ufs = grupo(daSemana, (x) => x.e.uf || ufDoNumero(x.e.n), 30).filter((g) => !g.pouco).sort((a, b) => b.taxa - a.taxa).slice(0, 6);
  const cids = grupo(daSemana, (x) => x.e.cid ? x.e.cid + (x.e.uf ? " - " + x.e.uf : "") : "", 25).filter((g) => !g.pouco).sort((a, b) => b.taxa - a.taxa).slice(0, 5);
  const respEv = eventos.filter((e) => real(e) && dentro(diaSP(e.t), de, ate));
  const respHora = []; for (let h = 7; h <= 22; h++) respHora.push({ k: h, n: respEv.filter((e) => horaSP(e.t) === h).length });
  const totResp = respEv.length;
  const vdSem = (vendas || []).filter((v) => dentro(v.dia, de, ate));
  const vUf = new Map(); for (const v of vdSem) { const u = ix.onde(v.n).uf || "?"; vUf.set(u, (vUf.get(u) || 0) + 1); }
  const vendasUf = [...vUf.entries()].map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n).slice(0, 6);
  const was = grupo(daSemana, (x) => x.e.wa, 0).map((g) => {
    const sites = eventos.filter((e) => e.k === "site" && e.wa === g.k && dentro(diaSP(e.t), de, ate)).length;
    return Object.assign(g, { rot: rotuloWa(snaps, g.k), site: sites, vendas: vdSem.filter((v) => v.wa === g.k).length });
  }).sort((a, b) => a.rot.localeCompare(b.rot, "pt", { numeric: true }));
  const taxaGeral = N.env ? 100 * N.resp / N.env : 0;
  for (const w of was) w.alerta = w.env >= 60 && taxaGeral > 0 && w.taxa < taxaGeral * 0.5;
  // follow-up: respondeu = há resposta de verdade depois dele e antes do follow-up seguinte
  const fuEv = eventos.filter((e) => e.k === "fu" && dentro(diaSP(e.t), de, ate));
  const fuLinha = (fq, fn) => {
    const l = fuEv.filter((e) => e.fq === fq && (fn === 1 ? e.fn === 1 : e.fn >= 2));
    const r = l.filter((e) => { const h = ix.de(e.n); const prox = h.find((p) => p.k === "fu" && p.t > e.t); return h.some((o) => real(o) && o.t > e.t && (!prox || o.t < prox.t)); }).length;
    return { env: l.length, resp: r };
  };
  const follow = { s1: fuLinha("site", 1), s2: fuLinha("site", 2), p1: fuLinha("preco", 1), p2: fuLinha("preco", 2) };
  follow.voltaram = follow.s1.resp + follow.s2.resp + follow.p1.resp + follow.p2.resp;
  follow.vendas = vdSem.filter((v) => ix.de(v.n).some((e) => e.k === "fu" && e.t < v.t + 86400e3)).length;
  const quentes = [];
  for (const [k, l] of ix.porCli) {
    const p = [...l].reverse().find((e) => e.k === "preco"); if (!p || diaSP(p.t) > ate || uteisEntre(diaSP(p.t), ate) > 10 || ix.vend.has(k)) continue;
    const d = depois(l, p.t, "preco"); if (d.recusa) continue;
    const dd = uteisEntre(diaSP(p.t), ate);
    const temp = d.quente ? "Quente" : (d.calado && dd > 4) ? "Frio" : "Morno";
    quentes.push({ n: p.n, lugar: lugar(ix.onde(p.n)), ha: dd === 0 ? "hoje" : "há " + dd + " dia" + (dd > 1 ? "s" : ""), txt: d.txt, temp, t: p.t });
  }
  const ot = { Quente: 0, Morno: 1, Frio: 2 }; quentes.sort((a, b) => ot[a.temp] - ot[b.temp] || b.t - a.t);
  const ev = eventos.filter((e) => dentro(diaSP(e.t), de, ate));
  const sug = { total: ev.filter((e) => e.k === "sug").length, ok: ev.filter((e) => e.k === "sugOk").length, ed: ev.filter((e) => e.k === "sugEd").length };
  sug.ign = Math.max(0, sug.total - sug.ok - sug.ed);
  const textos = { perguntas: respEv.filter((e) => e.ia === "pergunta" || e.c === "preco").map((e) => e.x).filter(Boolean), recusas: respEv.filter((e) => e.c === "recusa").map((e) => e.x).filter(Boolean) };

  // conclusões por regra
  const C = {};
  const melhorH = horas.filter((h) => !h.pouco).sort((a, b) => b.taxa - a.taxa);
  const piorH = [...melhorH].reverse();
  C.horas = melhorH.length >= 3 ? "As mensagens das " + melhorH[0].k + "h tiveram " + pct(melhorH[0].resp, melhorH[0].env) + " de resposta; as das " + piorH[0].k + "h, " + pct(piorH[0].resp, piorH[0].env) + ". Concentre o envio nos horários em destaque." : "Ainda são poucos envios por horário para comparar. O gráfico fica confiável com mais semanas.";
  const dOk = dias.filter((d) => !d.pouco).sort((a, b) => b.taxa - a.taxa);
  const nd = ["", "segunda", "terça", "quarta", "quinta", "sexta"];
  C.dias = dOk.length >= 3 ? "O melhor dia foi " + nd[dOk[0].k] + " (" + pct(dOk[0].resp, dOk[0].env) + ") e o pior foi " + nd[dOk[dOk.length - 1].k] + " (" + pct(dOk[dOk.length - 1].resp, dOk[dOk.length - 1].env) + ")." : "Ainda são poucos envios por dia para comparar.";
  C.ufs = ufs.length >= 2 ? ufs[0].k + " respondeu " + pct(ufs[0].resp, ufs[0].env) + " e " + ufs[ufs.length - 1].k + ", " + pct(ufs[ufs.length - 1].resp, ufs[ufs.length - 1].env) + "." + (N.vendas < 10 ? " Nas vendas, " + N.vendas + " no total é pouco para comparar estados." : "") : "Só um estado teve envio suficiente nesta semana.";
  const fracos = was.filter((w) => w.alerta);
  C.was = fracos.length ? fracos.map((w) => w.rot).join(", ") + " respondeu menos da metade da média (" + pct(N.resp, N.env) + "). Pode ser número marcado como spam ou lista ruim." : "Nenhum WhatsApp ficou muito abaixo da média de " + pct(N.resp, N.env) + ".";
  const f1 = follow.s1.env + follow.p1.env, r1 = follow.s1.resp + follow.p1.resp, f2 = follow.s2.env + follow.p2.env, r2 = follow.s2.resp + follow.p2.resp;
  C.follow = f1 + f2 < 15 ? "Ainda são poucos follow-ups para tirar conclusão." : "A 1ª mensagem trouxe " + pct(r1, f1, 0) + " de resposta e a 2ª, " + pct(r2, f2, 0) + "." + (f2 >= 10 && r2 / Math.max(1, f2) < 0.15 ? " Com esse resultado, uma 3ª mensagem não compensa." : "");
  C.funil = N.env ? pct(N.env - N.resp, N.env, 0) + " não respondem à primeira mensagem." + (N.preco - N.vendas > 0 ? " Depois do preço, " + (N.preco - N.vendas) + " clientes ficaram sem decidir: é a perda mais fácil de recuperar." : "") : "Sem envio registrado na semana.";
  const comDado = semanas.filter((s) => s.env);
  C.semanas = comDado.length < 3 ? "O histórico ainda tem menos de três semanas. A tendência aparece com o tempo." : "A resposta foi de " + pct(comDado[0].taxa, 100) + " na semana de " + comDado[0].r + " para " + pct(semanas[5].taxa, 100) + " agora; as vendas, de " + comDado[0].vendas + " para " + semanas[5].vendas + " por semana.";
  C.sug = sug.total ? pct(sug.ok, sug.total, 0) + " das sugestões foram aprovadas como vieram. Acima de 90% por duas semanas seguidas, dá para pensar em liberar as respostas simples no automático." : "Nenhuma sugestão de resposta foi gerada nesta semana.";
  const picos = [...respHora].sort((a, b) => b.n - a.n).slice(0, 2).sort((a, b) => a.k - b.k);
  C.respHora = totResp >= 30 ? "Os picos são às " + picos.map((p) => p.k + "h").join(" e às ") + ". Quem responde rápido nesses horários pega o cliente ainda com o assunto na cabeça." : "Ainda são poucas respostas para ver os picos.";
  const passos = [];
  if (melhorH.length >= 3) passos.push({ t: "Enviar nos melhores horários", p: "Concentrar o envio perto das " + melhorH.slice(0, 2).map((h) => h.k + "h").join(" e das ") + ".", s: pct(melhorH[0].resp, melhorH[0].env) + " de resposta contra " + pct(piorH[0].resp, piorH[0].env) + " às " + piorH[0].k + "h" });
  if (ufs.length >= 2) passos.push({ t: "Priorizar " + ufs[0].k, p: "No próximo \"preparar\", começar por " + ufs.slice(0, 2).map((u) => u.k).join(" e ") + ".", s: "Maiores taxas de resposta da semana" });
  if (quentes.length) passos.push({ t: "Chamar os " + quentes.length + " clientes quentes", p: "Pediram o preço e ainda não fecharam. A lista está neste relatório.", s: "É onde está a venda mais próxima" });
  if (grupos && grupos.perguntas && grupos.perguntas[0]) passos.push({ t: "Rever a mensagem de abertura", p: "A dúvida mais comum foi: " + grupos.perguntas[0].r + ".", s: "Apareceu " + grupos.perguntas[0].n + " vezes" });
  if (fracos.length) passos.push({ t: "Poupar " + fracos[0].rot, p: "Reduzir o envio nele por uma semana e observar.", s: pct(fracos[0].resp, fracos[0].env) + " de resposta contra " + pct(N.resp, N.env) + " da média" });
  if (totResp >= 30) passos.push({ t: "Estar disponível às " + picos.map((p) => p.k + "h").join(" e às "), p: "São os horários em que mais respostas chegam.", s: pct(picos[0].n + picos[1].n, totResp, 0) + " das respostas nesses dois horários" });
  if (!passos.length) passos.push({ t: "Continuar registrando", p: "Ainda há pouco dado para apontar mudanças.", s: "O relatório fica útil com duas semanas de uso" });

  return { tipo: "semana", de, ate, N, A, semanas, horas, dias, ufs, cids, respHora, totResp, vendasUf, was, follow, quentes, sug, textos, grupos: grupos || null, C, passos: passos.slice(0, 6),
    titulo: "Semana de " + ddmm(de) + " a " + ddmm(ate) + " de " + ate.slice(0, 4) };
}
