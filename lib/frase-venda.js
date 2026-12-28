// Entende a venda escrita de qualquer jeito. Mesmo leitor usado em Projetos, no Gestao 360.
const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
export function entender(txt, VEND = []) {
 let s=' '+txt.replace(/\s+/g,' ').trim()+' ';const o={faltou:[]},n=()=>norm(s);
 const tira=re=>{const m=s.match(re);if(m)s=s.replace(m[0],' | ');return m};
 let m=tira(/(?:\+?55\s?)?\(?\d{2}\)?[\s-]?9?\d{4}[\s-]?\d{4}(?!\d)/);if(m)o.phone=m[0].trim();
 m=tira(/comiss[aã]o\s*(?:de\s*)?(\d{1,3})\s*%?/i);if(m)o.commissionPct=+m[1];
 m=tira(/(?:prazo\s*(?:de\s*)?(?:entrega\s*)?(?:de\s*|em\s*|:\s*)?)?(\d{1,3})\s*dias?(?:\s+de prazo)?/i);if(m)o.prazo=+m[1];
 m=tira(/(?:pagamento\s*)?(?:no\s+|em\s+)?(?:pix\s*)?(?:pagamento\s*)?(?:para\s+)?(?:ap[oó]s|depois|na|no final|final)\s*(?:d[ae]\s*|a\s*)?entrega/i);if(m)o.payment='entrega';
 if(!o.payment){m=tira(/(?:pagamento\s*)?(?:no\s+|em\s+)?(cart[aã]o|pix)?\s*(?:em\s*)?(\d{1,2})\s*x(?:\s*(?:no|de)?\s*(cart[aã]o|pix))?/i);if(m){const c=/cart/i.test(m[0]);o.payment=c?'cartao':+m[2]===2?'pix2':'Pix em '+m[2]+'x';if(c)o.parcelas=+m[2]}}
 if(!o.payment&&(m=tira(/(?:pagamento\s*)?(?:no\s+pix\s+|pix\s+)?[aà]\s*vista(?:\s*no pix)?/i)))o.payment='avista';
 if(!o.payment&&(m=tira(/(?:pagamento\s*)?(?:no\s+|em\s+)?cart[aã]o/i)))o.payment='cartao';
 if(!o.payment)tira(/pagamento\s*(?:no\s+)?(?:pix)?/i);
 const ig=/\b(instagra[mn]|insta|instragra[mn])\b/.test(n()),g=/\b(google|gmb)\b/.test(n())||(!ig&&/\bperfil\b/.test(n())),w=/\b(site|saite|pagina)s?\b/.test(n());o.service=ig?(g&&w?'todos':g?'google_ig':w?'site_ig':'instagram'):g&&w?'both':g?'google':w?'site':'';if(!o.service)o.faltou.push('o serviço');
 s=s.replace(/\b(e|mais|com|\+)?\s*(perfil\s*(do|no)?\s*(google|instagram|insta)|google|gmb|instagra[mn]|instragra[mn]|insta|perfil|site)\b/gi,' | ');
 m=tira(/(?:valor\s*(?:de\s*)?|por\s*)?(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+|\d{2,6})(?:,(\d{2}))?\s*(?:reais)?/i);if(m)o.value=+(m[1].replace(/\./g,'')+'.'+(m[2]||'0'));else o.faltou.push('o valor');
 m=tira(/vendedora?\s*(?:foi\s*|[ée]\s+|:\s*)?(?:o\s+|a\s+)?([\p{L}]+(?:\s+Pedro)?)/iu);let v=m?.[1];if(v&&/^(ele|eu)$/i.test(v))v='Eliel';if(!v){const q=VEND.find(x=>n().match(new RegExp('\\b'+norm(x).split(' ')[0]+'\\b')));if(q){v=q;s=s.replace(new RegExp('\\b'+q.split(' ')[0]+'(\\s+Pedro)?\\b','i'),' | ')}}
 if(v){const q=VEND.find(x=>norm(x).split(' ')[0]===norm(v).split(' ')[0]);o.seller=q||v[0].toUpperCase()+v.slice(1)}else o.faltou.push('o vendedor');
 const lim=x=>x.replace(/[|,;:.]+/g,'|').split('|').map(y=>y.trim()).filter(y=>y&&!/^(e|de|do|da|o|a|no|em|com|prazo|valor|por)$/i.test(y))[0]||'';
 const i=s.search(/fecho?u?\b/i);let c='';if(i>=0){c=lim(s.slice(0,i));if(!c||/^(o |a )?cliente$/i.test(c))c=lim(s.slice(i).replace(/fecho?u?\b\s*(com\s+)?/i,''))}else c=lim(s);
 c=c.replace(/^(o |a )/i,'');if(/^cliente\s+.{3,}/i.test(c))c=c.replace(/^cliente\s+/i,'');o.client=c?c[0].toUpperCase()+c.slice(1):'';if(!c)o.faltou.unshift('o cliente');return o}
