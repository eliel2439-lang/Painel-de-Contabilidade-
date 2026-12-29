// Metas ditas pelo dono em 29/12/2026. Mudou a meta, muda aqui.
export const META_MSG = { Eliel: 500, Guilherme: 400, Raquel: 250, Marcos: 100 };   // mensagens por dia útil
export const METAS_DESDE = "2027-01";                                                // o acumulado do mês só é cobrado a partir daqui
export const META_PEDIDO = 0.05;                                                     // de quem recebeu mensagem, quantos pedem o site
export const META_RECEBER = 0.7;                                                     // do que vendeu no mês, quanto já entrou
export const PARTE_VENDA = { Eliel: 0.4, Guilherme: 0.3, Raquel: 0.2, Marcos: 0.1 }; // divisão da meta de vendas do mês
export const MIN_VENDAS_TAXA = 5;                                                    // antes disso o fechamento fica cinza
const FERIADOS = new Set(["2027-01-01", "2027-02-08", "2027-02-09", "2027-03-26", "2027-04-21", "2027-05-27", "2027-09-07", "2027-10-12", "2027-11-02", "2027-11-15", "2027-12-25", "2026-12-25"]);
export const util = (d) => { const s = new Date(d + "T12:00:00Z").getUTCDay(); return s > 0 && s < 6 && !FERIADOS.has(d); };
export function uteisDoMes(m) { const l = []; for (let i = 1; i <= new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate(); i++) { const d = m + "-" + String(i).padStart(2, "0"); if (util(d)) l.push(d); } return l; }
