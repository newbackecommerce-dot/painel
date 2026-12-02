/* OPERAÇÃO HOJE (25/11) — visão inicial do Painel Pro. Só lê /api/operacao (arquivos locais), relê a cada 60 s.
   Fonte ausente = "sem dado"; fonte com mais de 30 min = cinza ("dado velho"). Nada é inventado. */
(function(){
const COR = {GOLD:'#ffc83d', DECOR:'#c084fc', HC:'#2fd27a', DBE:'#4c8dff', JP:'#ff8a3d', ALIANCA:'#22d3ee', NASCENTE:'#ff6b9a'};
const NOME = {GOLD:'Newback Gold', DECOR:'New Back Decor', HC:'Home Center', DBE:'DBE Vendas', JP:'JP Vendas', ALIANCA:'Aliança', NASCENTE:'Nascente'};
const esc = s => String(s ?? '').replace(/[&<>"]/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
const n = v => Number(v||0).toLocaleString('pt-BR');
const VELHO = 30;
const css = `
#op{padding:14px 20px 28px}
#op .oph{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:12px}
#op .oph h2{margin:0;font-size:22px;letter-spacing:.5px;font-weight:900}
#op .oph .t{color:var(--mu);font:500 12px var(--mono)}
#op .tot{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}
#op .tk{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px;border-top:4px solid var(--line)}
#op .tk>b{display:block;font-size:30px;line-height:1.05;font-weight:900;font-variant-numeric:tabular-nums}
#op .tk>b small{font-size:15px;color:var(--mu);font-weight:600}
#op .tk span{font-size:11px;color:var(--mu);text-transform:uppercase;letter-spacing:.5px;font-weight:700}
#op .lay{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:14px;align-items:start}
#op .cs{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
#op .cc{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px 14px 14px;border-left:6px solid var(--line)}
#op .cc.verm{border-color:rgba(255,77,94,.55)}#op .cc.amar{border-color:rgba(255,176,32,.45)}#op .cc.verde{border-color:rgba(47,210,122,.35)}
#op .cc .hd{display:flex;align-items:center;gap:8px;margin-bottom:8px}
#op .cc .hd .nm{font-size:19px;font-weight:900;letter-spacing:.3px}
#op .cc .hd small{color:var(--mu);font-size:11.5px}
#op .dot{width:14px;height:14px;border-radius:50%;margin-left:auto;flex:none;background:var(--mu2)}
#op .dot.verm{background:var(--er);box-shadow:0 0 0 4px rgba(255,77,94,.18);animation:pulse 1.4s infinite}#op .dot.amar{background:var(--wa)}#op .dot.verde{background:var(--ok)}
#op .pr{display:flex;align-items:flex-end;gap:10px}
#op .pr .big{font-size:40px;font-weight:900;line-height:1;font-variant-numeric:tabular-nums}
#op .pr .big small{font-size:16px;color:var(--mu);font-weight:600}
#op .pr svg{margin-left:auto;flex:none}
#op .lb{font-size:10.5px;color:var(--mu);text-transform:uppercase;letter-spacing:.5px;font-weight:700}
#op .bar{height:12px;background:#0b0e14;border-radius:7px;overflow:hidden;margin:7px 0 3px;border:1px solid var(--line)}
#op .bar>div{height:100%;border-radius:6px;background:linear-gradient(90deg,var(--info),var(--ok))}
#op .sm{font-size:11.5px;color:var(--mu)}#op .sm b{color:var(--tx)}
#op .tl{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
#op .ti{background:var(--card2);border-radius:12px;padding:8px 10px;border-left:4px solid var(--mu2);min-width:0}
#op .ti>b{display:block;font-size:26px;font-weight:900;line-height:1.1;font-variant-numeric:tabular-nums}
#op .ti>b small{font-size:13px;font-weight:600;color:var(--mu)}
#op .ti .sm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#op .ti.verde{border-left-color:var(--ok)}#op .ti.verde>b{color:var(--ok)}
#op .ti.amar{border-left-color:var(--wa)}#op .ti.amar>b{color:var(--wa)}
#op .ti.verm{border-left-color:var(--er)}#op .ti.verm>b{color:var(--er)}
#op .ti.sd>b{color:var(--mu2);font-size:15px;padding:6px 0}
#op .velho{opacity:.45;filter:grayscale(1)}
#op .hr{font:500 10px var(--mono);color:var(--mu2)}#op .velho .hr{color:var(--mu)}
#op .sd2{color:var(--mu2)}
#op aside .bx{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px 14px;margin-bottom:12px}
#op aside h3{margin:0 0 8px;font-size:14px;display:flex;align-items:baseline;gap:8px}#op aside h3 span{margin-left:auto}
#op .al li{list-style:none;font-size:12px;padding:7px 9px;border-radius:9px;margin-bottom:6px;background:rgba(255,77,94,.09);border:1px solid rgba(255,77,94,.25);line-height:1.35;word-break:break-word}
#op .al li time{display:block;font:600 10.5px var(--mono);color:#ff8c97}
#op .al ul{margin:0;padding:0}
#op .ro{display:flex;align-items:center;gap:8px;font-size:12px;padding:4px 0;border-bottom:1px solid var(--line)}
#op .ro i{width:11px;height:11px;border-radius:50%;flex:none;background:var(--mu2)}#op .ro i.v{background:var(--ok)}#op .ro i.m{background:var(--er);animation:pulse 1.4s infinite}
#op .ch8 .bars{display:flex;align-items:flex-end;gap:5px;height:70px;margin-top:6px}
#op .ch8 .bars div{flex:1;background:linear-gradient(0deg,var(--info),var(--ok));border-radius:4px 4px 0 0;min-height:2px;position:relative}
#op .ch8 .xs{display:flex;gap:5px;font:500 9.5px var(--mono);color:var(--mu2)}#op .ch8 .xs span{flex:1;text-align:center}
.vtabs{display:flex;gap:8px;padding:10px 20px 0;flex-wrap:wrap}
.vtabs .vanu{border-color:#2fd27a;color:#2fd27a}
#op .ti,#op .tk{cursor:pointer}#op .ti:hover,#op .tk:hover,#op .cc>div[role=button]:hover{filter:brightness(1.18)}
.vtabs button{border:1px solid var(--line);background:var(--card);color:var(--tx);border-radius:12px;padding:10px 18px;font-weight:800;font-size:14px;letter-spacing:.3px}
.vtabs button.on{background:var(--ac);color:#14161c;border-color:var(--ac)}
body.modo-op .topo2, body.modo-op main, body.modo-op footer{display:none}
body:not(.modo-op) #op{display:none}
@media (max-width:900px){#op .lay{grid-template-columns:1fr}#op{padding:12px 16px 24px}.vtabs{padding:10px 16px 0}#op .cs{grid-template-columns:1fr}}
@media (max-width:420px){#op .tot{grid-template-columns:1fr 1fr}#op .tk>b{font-size:24px}#op .pr .big{font-size:34px}}
`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

const velho = f => f && f.idade_min > VELHO;
const hr = f => f ? `<span class="hr">${esc(f.lido)}${velho(f) ? ' · dado velho' : ''}</span>` : '';
const pior = cs => cs.includes('verm') ? 'verm' : cs.includes('amar') ? 'amar' : cs.includes('verde') ? 'verde' : '';

function spark(vals, cor){
  const w = 110, h = 40;
  if (!vals.length) return '';
  const mx = Math.max(1, ...vals), mn = Math.min(...vals), sp = Math.max(1, mx - mn);
  const pts = vals.map((v, i) => `${(vals.length === 1 ? w : i * w / (vals.length - 1)).toFixed(1)},${(h - 4 - (v - mn) / sp * (h - 8)).toFixed(1)}`).join(' ');
  const last = pts.split(' ').pop().split(',');
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><polyline points="${pts}" fill="none" stroke="${cor}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${last[0]}" cy="${last[1]}" r="3.5" fill="${cor}"/></svg>`;
}

function tile(ac, cls, big, lbl, sub, f){
  return `<div class="ti ${cls}${velho(f) ? ' velho' : ''}" onclick="abrirDet(${ac})" role="button" title="clique para ver o detalhe"><div class="lb">${lbl}</div><b>${big}</b><div class="sm">${sub || '&nbsp;'}</div>${hr(f)}</div>`;
}
const semDado = (lbl, d, ac) => `<div class="ti sd"${ac ? ` onclick="abrirDet(${ac})"` : ''} title="${esc(d && d.motivo)}"><div class="lb">${lbl}</div><b>sem dado</b><div class="sm">&nbsp;</div></div>`;
const dm = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) : '';

function cartao(c, D){
  const x = D.contas[c] || {}, P = D.promo, cores = [];
  let promo;
  const pc = P && !P.sem_dado && P.ultima.contas[c];
  if (pc){
    const tot = pc.aplicadas + pc.falta, pct = tot ? Math.round(pc.aplicadas / tot * 100) : 0;
    const serie = P.serie.map(s => (s.contas[c] || {}).aplicadas).filter(v => v !== undefined);
    promo = `<div class="${velho(P.fonte) ? 'velho' : ''}" onclick="abrirDet('promo','${c}')" role="button" style="cursor:pointer"><div class="lb">Promoções · entrou conferido ▸</div>
      <div class="pr"><div class="big">${n(pc.aplicadas)}<small> / ${n(tot)}</small></div>${spark(serie, COR[c])}</div>
      <div class="bar"><div style="width:${pct}%"></div></div>
      <div class="sm"><b>${pct}%</b> · falta <b>${n(pc.falta)}</b> · não cabe <b>${n(pc.nao_cabe)}</b> · <span class="hr">placar ${esc(P.ultima.hora)}${velho(P.fonte) ? ' · dado velho' : ''}</span></div></div>`;
    cores.push(pc.falta === 0 ? 'verde' : '');
  } else promo = `<div class="lb">Promoções</div><div class="pr"><div class="big sd2" style="font-size:20px">sem dado</div></div>`;

  let t = '';
  const pj = x.prejuizo;
  if (pj && !pj.sem_dado){
    const cl = pj.lido > 0 ? 'verm' : pj.total > 0 ? 'amar' : 'verde'; cores.push(cl);
    t += tile(`'prejuizo','${c}'`, cl, n(pj.total), 'Prejuízo em promo', `<b>${n(pj.lido)}</b> lido · <b>${n(pj.estimado)}</b> estimado`, pj.fonte);
  } else t += semDado('Prejuízo em promo', pj, `'prejuizo','${c}'`);
  const es = x.estoque;
  if (es && !es.sem_dado){
    const cl = es.total ? 'amar' : 'verde'; cores.push(cl);
    t += tile(`'estoque','${c}'`, cl, n(es.total), 'Estoque baixo', es.total ? 'anúncios' : 'tudo ok', es.fonte);
  } else t += semDado('Estoque baixo', es, `'estoque','${c}'`);
  const pg = x.perguntas;
  if (pg && !pg.sem_dado){
    const ab = pg.aberto != null ? pg.aberto : pg.lidas - pg.respondidas, cl = ab ? 'verm' : 'verde'; cores.push(ab ? 'amar' : 'verde');
    t += tile(`'perguntas','${c}'`, cl, `<span style="color:${ab ? 'var(--er)' : 'var(--ok)'}">${n(ab)}</span> <small style="color:var(--mu)">×</small> <span style="color:var(--ok)">${n(pg.respondidas)}</span>`, 'Perguntas em aberto × resp.', `${pg.posvenda ? `${n(pg.posvenda)} pós-venda · ` : ''}${dm(pg.dia)} ▸`, pg.fonte);
  } else t += semDado('Perguntas em aberto × resp.', pg, `'perguntas','${c}'`);
  const cp = x.campanha;
  if (cp && !cp.sem_dado){
    if (!cp.ativa) t += tile(`'campanha','${c}'`, '', '—', 'Campanha ativa', 'nenhuma ativa hoje' + (cp.seguinte ? ` · próx. ${esc(cp.seguinte.nome)} ${dm(cp.seguinte.inicio)}` : ''), cp.fonte);
    else {
      cores.push(cp.cor);
      const sg = cp.seguinte ? `→ ${esc(cp.seguinte.nome)} ${dm(cp.seguinte.inicio)}` : '<b style="color:var(--er)">sem seguinte</b>';
      t += tile(`'campanha','${c}'`, cp.cor, `${cp.dias}<small> dia${cp.dias === 1 ? '' : 's'}</small>`, esc(cp.ativa.nome) + ' · até ' + dm(cp.ativa.fim), sg, cp.fonte);
    }
  } else t += semDado('Campanha', cp, `'campanha','${c}'`);

  const p = pior(cores);
  return `<section class="cc ${p}" style="border-left-color:${COR[c]}"><div class="hd"><div class="nm">${c}</div><small>${NOME[c]}</small><span class="dot ${p}"></span></div>${promo}<div class="tl">${t}</div></section>`;
}

function totais(D){
  const P = D.promo, cs = D.contas_ordem, soma = k => cs.reduce((a, c) => { const v = D.contas[c][k]; return a + (v && !v.sem_dado ? (k === 'perguntas' ? v.pendentes : v.total) : 0); }, 0);
  let h = '';
  if (P && !P.sem_dado){
    const ap = cs.reduce((a, c) => a + ((P.ultima.contas[c] || {}).aplicadas || 0), 0), fa = cs.reduce((a, c) => a + ((P.ultima.contas[c] || {}).falta || 0), 0);
    h += `<div class="tk${velho(P.fonte) ? ' velho' : ''}" onclick="abrirDet('promo','GOLD')" style="border-top-color:var(--ok)"><b>${n(ap)}<small> / ${n(ap + fa)}</small></b><span>Promo entrou ▸</span></div>`;
  } else h += `<div class="tk"><b class="sd2" style="font-size:18px">sem dado</b><span>Promoções</span></div>`;
  h += `<div class="tk" onclick="abrirDet('prejuizo','GOLD')" style="border-top-color:var(--wa)"><b>${n(soma('prejuizo'))}</b><span>Prejuízo em promo ▸</span></div>`;
  const eb = soma('estoque');
  h += `<div class="tk" onclick="abrirDet('estoque','GOLD')" style="border-top-color:${eb ? 'var(--wa)' : 'var(--ok)'}"><b>${n(eb)}</b><span>Estoque baixo ▸</span></div>`;
  const pa = cs.reduce((a, c) => { const v = D.contas[c].perguntas; return a + (v && !v.sem_dado ? (v.aberto != null ? v.aberto : v.lidas - v.respondidas) : 0); }, 0);
  h += `<div class="tk" onclick="abrirDet('perguntas','GOLD')" style="border-top-color:${pa ? 'var(--er)' : 'var(--ok)'}"><b style="color:${pa ? 'var(--er)' : 'var(--ok)'}">${n(pa)}</b><span>Perguntas em aberto ▸</span></div>`;
  const K = D.kits;
  if (K && !K.sem_dado){
    const pct = Math.round(K.prontas / K.plano * 100);
    h += `<div class="tk" onclick="abrirDet('kits','')" style="border-top-color:#c084fc"><b>${n(K.prontas)}<small> / ${K.plano}</small></b><span>Kits c/ imagens (${pct}%) ▸</span><div class="bar" style="height:8px;margin:6px 0 0"><div style="width:${Math.min(100, pct)}%"></div></div></div>`;
  } else h += `<div class="tk"><b class="sd2" style="font-size:18px">sem dado</b><span>Kits</span></div>`;
  const R = D.rotinas;
  if (R && !R.sem_dado){
    const A = R.itens.filter(r => r.ativa), v = A.filter(r => r.vivo).length, m = A.length;
    window.__ROT = R;
    h += `<div class="tk" onclick="abrirRotinas()" style="cursor:pointer;border-top-color:${v === m ? 'var(--ok)' : 'var(--er)'}" title="clique para ver uma a uma"><b style="color:${v === m ? 'var(--ok)' : 'var(--er)'}">${v}<small> / ${m}</small></b><span>Rotinas vivas ▸</span></div>`;
  }
  return h;
}

function grafico(P){
  if (!P || P.sem_dado) return `<div class="bx"><h3>Promoções · evolução</h3><div class="sd2">sem dado</div></div>`;
  const tot = P.serie.map(s => Object.values(s.contas).reduce((a, v) => a + v.aplicadas, 0)), mx = Math.max(1, ...tot);
  return `<div class="bx ch8${velho(P.fonte) ? ' velho' : ''}" onclick="abrirDet('promo','GOLD')" style="cursor:pointer"><h3>Promo entrou · últimas ${P.serie.length} leituras <span>${hr(P.fonte)}</span></h3>
    <div class="bars">${tot.map(v => `<div style="height:${Math.max(3, v / mx * 100)}%" title="${v}"></div>`).join('')}</div>
    <div class="xs">${P.serie.map((s, i) => `<span>${esc(s.hora)}<br><b style="color:var(--tx)">${tot[i]}</b></span>`).join('')}</div></div>`;
}

function lateral(D){
  let h = grafico(D.promo);
  const A = D.alertas;
  h += `<div class="bx al" onclick="abrirDet('alertas','')" style="cursor:pointer"><h3>🔴 Alertas críticos ▸ <span>${A && !A.sem_dado ? hr(A.fonte) : ''}</span></h3>`;
  if (!A || A.sem_dado) h += '<div class="sd2">sem dado</div>';
  else if (!A.linhas.length) h += '<div class="sm">nenhum</div>';
  else h += '<ul>' + A.linhas.map(l => { const m = l.match(/^(\d\d\/\d\d \d\d:\d\d)\s+(?:CRITICO\s+)?(.*)$/); return `<li>${m ? `<time>${esc(m[1])}</time>${esc(m[2])}` : esc(l)}</li>`; }).join('') + '</ul>';
  h += '</div>';
  const R = D.rotinas;
  h += `<div class="bx"><h3>Rotinas obrigatórias <span>${R && !R.sem_dado ? hr(R.fonte) : ''}</span></h3>`;
  if (!R || R.sem_dado) h += '<div class="sd2">sem dado</div>';
  else h += R.itens.filter(r => r.ativa).map(r => `<div class="ro" title="${esc(r.padrao)}"><i class="${r.vivo === true ? 'v' : r.vivo === false ? 'm' : ''}"></i>${esc(r.nome)}</div>`).join('');
  return h + '</div>';
}

let ult = null, carregando = false;
async function carregar(){
  if (carregando || document.hidden || !document.body.classList.contains('modo-op')) return;
  carregando = true;
  try {
    const r = await fetch('/api/operacao', {cache: 'no-store'});
    if (r.status === 401) { setTimeout(carregar, 15000); return; }
    const D = await r.json(); ult = Date.now();
    const el = document.getElementById('op');
    el.innerHTML = `<div class="oph"><h2>OPERAÇÃO HOJE</h2><span class="t">lido ${esc(D.gerado)} · relê a cada 60 s · cinza = dado com mais de 30 min</span></div>
      <div class="tot">${totais(D)}</div>
      <div class="lay"><div class="cs">${D.contas_ordem.map(c => cartao(c, D)).join('')}</div><aside>${lateral(D)}</aside></div>`;
  } catch (e) {
    const el = document.getElementById('op');
    if (!ult) el.innerHTML = '<div class="oph"><h2>OPERAÇÃO HOJE</h2><span class="t">sem resposta do painel — tentando de novo</span></div>';
  } finally { carregando = false; }
}

function modo(op){
  document.body.classList.toggle('modo-op', op);
  document.querySelectorAll('.vtabs button[data-v]').forEach(b => b.classList.toggle('on', (b.dataset.v === 'op') === op));
  try { history.replaceState(null, '', op ? location.pathname : '#contas'); } catch (e) {}
  if (op && (!ult || Date.now() - ult > 30000)) carregar();
  if (typeof sincStreams === 'function') setTimeout(sincStreams, 50);
}
document.querySelectorAll('.vtabs button[data-v]').forEach(b => b.addEventListener('click', () => modo(b.dataset.v === 'op')));
modo(location.hash !== '#contas');
setInterval(carregar, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && (!ult || Date.now() - ult > 60000)) carregar(); });
window.Operacao = {carregar, modo};
})();

function abrirRotinas(){
  const esc = t => String(t == null ? "" : t).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const hr = F => F && F.lido ? ("lido " + F.lido) : "";
  const R = window.__ROT; if (!R) return;
  let o = document.getElementById('modalRot');
  if (!o){ o = document.createElement('div'); o.id = 'modalRot';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:9999;display:flex;align-items:center;justify-content:center;padding:12px';
    o.onclick = e => { if (e.target === o) o.remove(); }; document.body.appendChild(o); }
  const cor = r => !r.ativa ? '#6b7280' : r.vivo === true ? 'var(--ok)' : r.vivo === false ? 'var(--er)' : '#eab308';
  const st = r => !r.ativa ? 'DESLIGADA (de propósito)' : r.vivo === true ? 'RODANDO' : r.vivo === false ? 'PARADA' : '?';
  const linhas = R.itens.slice().sort((a,b) => (b.ativa - a.ativa)).map(r => `
    <div style="display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-bottom:1px solid #ffffff14">
      <span style="width:12px;height:12px;border-radius:50%;background:${cor(r)};margin-top:5px;flex:none"></span>
      <div style="flex:1"><div style="font-weight:600">${esc(r.nome)}</div>
        <div style="font-size:12px;opacity:.75">${st(r)} · ${r.religa_sozinho ? 'religa sozinho' : 'só alerta (sem comando)'}</div>
        ${r.obs ? `<div style="font-size:12px;opacity:.6;margin-top:2px">${esc(r.obs)}</div>` : ''}</div></div>`).join('');
  o.innerHTML = `<div style="background:#111827;color:#e5e7eb;border-radius:14px;max-width:620px;width:100%;max-height:85vh;overflow:auto;padding:16px 18px">
    <div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0">Rotinas obrigatórias</h3>
    <button onclick="document.getElementById('modalRot').remove()" style="background:#374151;color:#fff;border:0;border-radius:8px;padding:6px 12px;cursor:pointer">fechar</button></div>
    <div style="font-size:12px;opacity:.6;margin:4px 0 8px">${hr(R.fonte)}</div>${linhas}</div>`;
}

window.abrirRotinas = abrirRotinas;


/* ===== 25/11 DRILL-DOWN: todo cartão/número abre o detalhe (GET /api/operacao/detalhe?tipo=&conta=), só leitura ===== */
(function(){
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const hr = F => F && F.lido ? ('lido ' + F.lido + (F.idade_min > 30 ? ' · dado velho' : '')) : '';
const CONTAS = ['GOLD','DECOR','HC','DBE','JP','ALIANCA','NASCENTE'];
const POR_CONTA = {perguntas:1, promo:1, prejuizo:1, estoque:1, campanha:1};
const mlbLink = m => { const d = String(m || '').replace(/\D/g, ''); return d ? `<a href="https://produto.mercadolivre.com.br/MLB-${d}" target="_blank" rel="noopener" style="color:#8fb6ff;white-space:nowrap">MLB${d} ↗</a>` : '—'; };
const brl = v => (v === null || v === undefined || v === '') ? '—' : (isNaN(+String(v).replace(',', '.')) ? esc(v) : 'R$ ' + (+String(v).replace(',', '.')).toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2}));
const pill = (t, c) => `<span style="display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:${c}22;color:${c};white-space:nowrap">${esc(t)}</span>`;
const COR_ST = {ok:'#2fd27a', sem_regra:'#ffb020', posvenda:'#c084fc', erro:'#ff4d5e', aplicada:'#2fd27a', falta:'#ffb020', nao_cabe:'#ff4d5e', ja_ok:'#4c8dff',
  'no Drive':'#2fd27a', pronto:'#4c8dff', faltando:'#ff4d5e', ATIVA:'#2fd27a', 'PRÓXIMA':'#4c8dff', ENCERRADA:'#8b93a7', lido:'#ff4d5e'};
const corDe = k => COR_ST[k] || '#8b93a7';
const stPill = r => r.st_status ? pill(r.st_status + (r.st_estoque != null ? ' · est ' + (+r.st_estoque).toLocaleString('pt-BR') : ''), /^ativ/i.test(r.st_status) ? '#2fd27a' : /paus/i.test(r.st_status) ? '#ffb020' : '#ff4d5e') : '<span style="opacity:.4">—</span>';
const stPreco = r => r.st_preco != null ? brl(r.st_preco) + (r.st_preco_promo != null ? ` <b style="color:#2fd27a">→ ${brl(r.st_preco_promo)}</b>` : '') : '—';
const ST_NOME = {ok:'respondida', sem_regra:'sem regra', posvenda:'pós-venda', erro:'erro', aplicada:'aplicada', falta:'falta', nao_cabe:'não cabe', ja_ok:'já ok', outro:'outro'};

const CFG = {
  perguntas: {tit: 'Perguntas pré-venda', abas: [['aberto','Em aberto'],['ok','Respondidas'],['todas','Todas']],
    filtro: (r, a) => a === 'todas' || (a === 'aberto' ? r.status !== 'ok' : r.status === 'ok'),
    resumo: L => { const ab = L.filter(r => r.status !== 'ok').length, ok = L.length - ab; return `<div style="display:flex;gap:10px;margin:8px 0">
      <div onclick="abrirDet.aba('aberto')" style="flex:1;cursor:pointer;background:#ff4d5e1f;border:1px solid #ff4d5e55;border-radius:12px;padding:8px 12px"><b style="display:block;font-size:34px;line-height:1;color:#ff4d5e">${ab}</b><span style="font-size:11px;font-weight:700;text-transform:uppercase;opacity:.8">em aberto</span></div>
      <div onclick="abrirDet.aba('ok')" style="flex:1;cursor:pointer;background:#2fd27a1f;border:1px solid #2fd27a55;border-radius:12px;padding:8px 12px"><b style="display:block;font-size:34px;line-height:1;color:#2fd27a">${ok}</b><span style="font-size:11px;font-weight:700;text-transform:uppercase;opacity:.8">respondidas pelo robô</span></div></div>`; },
    card: r => `<div style="padding:10px 0;border-bottom:1px solid #ffffff14">
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${pill(ST_NOME[r.status] || r.status, corDe(r.status))}<span style="font:500 11px var(--mono);opacity:.7">${esc(r.hora)} · ${esc(r.sku)}</span>${r.mlb ? mlbLink(r.mlb) : r.link ? `<a href="${esc(r.link)}" target="_blank" rel="noopener" style="color:#8fb6ff">anúncio ↗</a>` : ''}</div>
      <div style="margin-top:5px;font-weight:600">❓ ${esc(r.pergunta)}</div>
      ${r.resposta ? `<div style="margin-top:4px;font-size:13px;opacity:.85">🤖 ${esc(r.resposta)}</div>` : `<div style="margin-top:4px;font-size:12px;opacity:.55">sem resposta do robô</div>`}
      ${r.regra ? `<div style="font:500 10.5px var(--mono);opacity:.5;margin-top:2px">${esc(r.regra)}</div>` : ''}</div>`},
  promo: {tit: 'Promoções · certeira', abas: [['aplicada','Aplicadas'],['falta','Falta'],['nao_cabe','Não cabe'],['ja_ok','Já ok'],['todas','Todas']],
    filtro: (r, a) => a === 'todas' || r.grupo === a,
    cols: [['MLB', r => mlbLink(r.mlb)], ['SKU', r => esc(r.sku)], ['Situação', r => pill(ST_NOME[r.grupo] || r.grupo, corDe(r.grupo))], ['Ação', r => esc(r.acao)],
      ['%', r => esc(r.pct)], ['Recebe × custo', r => { const a = +r.recebe, b = +r.custo; return `${brl(r.recebe)} × ${brl(r.custo)}` + (a && b ? ` <b style="color:${a >= b ? '#2fd27a' : '#ff4d5e'}">${a >= b ? '▲' : '▼'}</b>` : ''); }],
      ['Preço → promo (ML)', stPreco], ['Status', stPill], ['Robô', r => r.robo ? esc(r.robo) + (r.relido ? ' ✓relido' : '') + (r.hora_robo ? ' ' + esc(r.hora_robo) : '') : '—'], ['Obs', r => `<span style="opacity:.65">${esc(r.obs)}</span>`]]},
  prejuizo: {tit: 'Prejuízo em promoção', abas: [['todas','Todas'],['lido','Recebe lido'],['est','Recebe estimado']],
    filtro: (r, a) => a === 'todas' || (a === 'lido' ? r.fonte_recebe === 'lido' : r.fonte_recebe !== 'lido'),
    cols: [['MLB', r => mlbLink(r.mlb)], ['SKU', r => esc(r.sku)], ['Campanha', r => esc(r.campanha_atual) || '—'], ['Preço base', r => brl(r.preco_base)], ['Final', r => brl(r.final_atual)],
      ['%', r => esc(r.pct_atual)], ['Custo', r => brl(r.custo)], ['Recebe', r => `<b style="color:${+r.recebe_est < +r.custo ? '#ff4d5e' : 'inherit'}">${brl(r.recebe_est)}</b>`],
      ['Fonte', r => pill(r.fonte_recebe === 'lido' ? 'lido' : 'estimado', r.fonte_recebe === 'lido' ? '#ff4d5e' : '#ffb020')], ['Ação', r => esc(r.acao) + (r.pct_novo ? ` → ${esc(r.pct_novo)}%` : '')], ['Vende', r => esc(r.vende)], ['Preço → promo (ML)', stPreco], ['Status', stPill]]},
  estoque: {tit: 'Estoque baixo', cols: [['MLB', r => mlbLink(r.mlb)], ['SKU', r => esc(r.sku)], ['Qtd', r => `<b style="color:#ffb020">${esc(r.quantidade)}</b>`], ['Preço', r => brl(r.preco)], ['Planilha', r => `<span style="opacity:.6">${esc(r.excel)}</span>`]]},
  campanha: {tit: 'Campanhas da conta', cols: [['Campanha', r => `<b>${esc(r.nome)}</b>`], ['Estado', r => pill(r.estado, corDe(r.estado))], ['Início', r => esc(r.inicio)], ['Fim', r => esc(r.fim)],
      ['Dias p/ acabar', r => r.estado === 'ENCERRADA' ? '—' : `<b style="color:${r.dias_p_acabar <= 5 ? '#ff4d5e' : 'inherit'}">${esc(r.dias_p_acabar)}</b>`], ['ID', r => `<span style="opacity:.55">${esc(r.id)}</span>`]]},
  kits: {tit: 'Kits · plano de 144', abas: [['todas','Todos'],['no Drive','No Drive'],['pronto','Pronto'],['faltando','Faltando']],
    filtro: (r, a) => a === 'todas' || r.status === a,
    cols: [['SKU do kit', r => `<b>${esc(r.sku)}</b>`], ['Status', r => pill(r.status, corDe(r.status))], ['Imagens', r => esc(r.imagens)], ['Tipo', r => esc(r.tipo)], ['Componentes', r => `<span style="opacity:.75">${esc(r.componentes)}</span>`], ['Custo', r => brl(r.custo)], ['Preço sug.', r => brl(r.preco)]]},
  alertas: {tit: 'Alertas críticos · últimas 24 h', cols: [['Hora', r => `<span style="font-family:var(--mono);white-space:nowrap">${esc(r.hora)}</span>`], ['Alerta', r => esc(r.texto)]]},
  anuncios: {tit: 'Anúncios criados pela equipe', abas: [['todas','Todos'],['KITS','KITS'],['Endurecedor','Endurecedor'],['relançamentos','Relançamentos']],
    filtro: (r, a) => a === 'todas' || r.tipo === a, contaFiltro: true,
    card: r => `<a href="https://produto.mercadolivre.com.br/MLB-${String(r.mlb).replace(/\D/g, '')}" target="_blank" rel="noopener" style="display:flex;flex-direction:column;background:#1b2030;border-radius:12px;overflow:hidden;text-decoration:none;color:inherit;border:1px solid #ffffff14">
      <div style="aspect-ratio:1;background:#0b0e14;display:grid;place-items:center">${r.foto ? `<img loading="lazy" src="${esc(r.foto)}" alt="" style="width:100%;height:100%;object-fit:cover">` : '<span style="opacity:.4;font-size:12px">sem foto</span>'}</div>
      <div style="padding:8px 9px;display:flex;flex-direction:column;gap:3px;min-width:0">
        <div style="display:flex;gap:5px;flex-wrap:wrap">${pill(r.conta, '#ffe14d')}${pill(r.tipo, r.tipo === 'KITS' ? '#c084fc' : r.tipo === 'Endurecedor' ? '#ff8a3d' : '#4c8dff')}${r.vendas ? pill(r.vendas + ' venda' + (r.vendas > 1 ? 's' : ''), '#2fd27a') : ''}</div>
        <div style="font-size:12.5px;font-weight:600;line-height:1.25;max-height:3.75em;overflow:hidden">${esc(r.titulo)}</div>
        <div style="font:500 10.5px var(--mono);opacity:.65;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.sku)}</div>
        <div style="font-size:11px;opacity:.75">${'MLB' + String(r.mlb).replace(/\D/g, '')} ↗ · ${esc(r.quando)}</div>
        ${r.st_preco != null ? `<div style="font-size:14px;font-weight:800">${r.st_preco_promo != null ? `<s style="opacity:.5;font-weight:500;font-size:11.5px">${brl(r.st_preco)}</s> <span style="color:#2fd27a">${brl(r.st_preco_promo)}</span>` : brl(r.st_preco)}</div>` : ''}
        <div>${stPill(r)}</div>
        <div style="font-size:11px;opacity:.75">${r.valor ? 'vendido ' + brl(r.valor) : r.recebe ? 'recebe ' + brl(r.recebe) : ''}</div></div></a>`,
    grade: true}
};

const S = {tipo: null, conta: '', aba: null, busca: '', pag: 0, d: null, contaF: ''};

function caixa(){
  let o = document.getElementById('modalDet');
  if (!o){
    o = document.createElement('div'); o.id = 'modalDet';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.62);z-index:9999;display:flex;align-items:center;justify-content:center;padding:10px';
    o.onclick = e => { if (e.target === o) fechar(); };
    document.body.appendChild(o);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('modalDet')) fechar(); });
  }
  return o;
}
function fechar(){ const o = document.getElementById('modalDet'); if (o) o.remove(); document.body.style.overflow = ''; }

async function abrirDet(tipo, conta){
  const C = CFG[tipo]; if (!C) return;
  S.tipo = tipo; S.conta = POR_CONTA[tipo] ? (conta || 'GOLD') : ''; S.aba = C.abas ? C.abas[0][0] : null;
  if (tipo === 'perguntas') S.aba = 'aberto';
  if (tipo === 'promo') S.aba = 'falta';
  S.busca = ''; S.pag = 0; S.d = null; S.contaF = '';
  document.body.style.overflow = 'hidden';
  render(); carregar();
}
async function carregar(){
  const q = `/api/operacao/detalhe?tipo=${encodeURIComponent(S.tipo)}&conta=${encodeURIComponent(S.conta)}`;
  try { const r = await fetch(q, {cache: 'no-store'}); S.d = r.ok ? await r.json() : {sem_dado: true, motivo: 'HTTP ' + r.status}; }
  catch (e) { S.d = {sem_dado: true, motivo: String(e)}; }
  render();
}

function linhasFiltradas(){
  const C = CFG[S.tipo], L = (S.d && S.d.linhas) || [], b = S.busca.trim().toLowerCase();
  return L.filter(r => (!C.filtro || C.filtro(r, S.aba)) && (!S.contaF || r.conta === S.contaF) && (!b || JSON.stringify(r).toLowerCase().includes(b)));
}

function render(){
  const o = caixa(), C = CFG[S.tipo], D = S.d;
  const chip = (on, txt, js) => `<button type="button" onclick="${js}" style="border:1px solid ${on ? '#ffe14d' : '#ffffff22'};background:${on ? '#ffe14d' : '#1b2030'};color:${on ? '#14161c' : '#e5e7eb'};border-radius:999px;padding:6px 12px;font-weight:700;font-size:12.5px;cursor:pointer;touch-action:manipulation">${txt}</button>`;
  let topo = '';
  if (POR_CONTA[S.tipo]) topo += `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0">${CONTAS.map(c => chip(c === S.conta, c, `abrirDet.conta('${c}')`)).join('')}</div>`;
  const L = D && !D.sem_dado ? D.linhas || [] : [];
  if (C.contaFiltro && L.length) topo += `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0">${chip(!S.contaF, 'Todas as contas', `abrirDet.contaF('')`)}${CONTAS.map(c => { const k = L.filter(r => r.conta === c).length; return k ? chip(S.contaF === c, `${c} <small style="opacity:.7">${k}</small>`, `abrirDet.contaF('${c}')`) : ''; }).join('')}</div>`;
  if (C.resumo && L.length) topo += C.resumo(L);
  if (C.abas && L.length) topo += `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0">${C.abas.map(([k, t]) => { const nn = L.filter(r => C.filtro(r, k) && (!S.contaF || r.conta === S.contaF)).length; return chip(S.aba === k, `${t} <small style="opacity:.75">${nn}</small>`, `abrirDet.aba('${k}')`); }).join('')}</div>`;
  let corpo;
  if (!D) corpo = '<div style="padding:30px;text-align:center;opacity:.6">carregando…</div>';
  else if (D.sem_dado) corpo = `<div style="padding:24px;text-align:center"><b style="font-size:18px;opacity:.6">sem dado</b><div style="font-size:12px;opacity:.5;margin-top:6px">${esc(D.motivo)}</div></div>`;
  else {
    const F = linhasFiltradas(), N = 200, pags = Math.max(1, Math.ceil(F.length / N)); if (S.pag >= pags) S.pag = pags - 1;
    const P = F.slice(S.pag * N, S.pag * N + N);
    const nav = pags > 1 ? `<div style="display:flex;gap:8px;align-items:center;justify-content:center;margin:10px 0">${chip(false, '‹ anterior', 'abrirDet.pag(-1)')}<span style="font-size:12px;opacity:.7">${S.pag * N + 1}–${S.pag * N + P.length} de ${F.length}</span>${chip(false, 'próxima ›', 'abrirDet.pag(1)')}</div>` : `<div style="font-size:12px;opacity:.6;margin:8px 0">${F.length} linha${F.length === 1 ? '' : 's'}</div>`;
    if (!F.length) corpo = '<div style="padding:24px;text-align:center;opacity:.55">nada nesta visão</div>';
    else if (C.grade) corpo = `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px">${P.map(C.card).join('')}</div>`;
    else if (C.card) corpo = P.map(C.card).join('');
    else corpo = `<div style="overflow-x:auto;-webkit-overflow-scrolling:touch"><table style="width:100%;border-collapse:collapse;font-size:12.5px">
      <thead><tr>${C.cols.map(c => `<th style="text-align:left;padding:7px 8px;border-bottom:1px solid #ffffff22;opacity:.7;font-size:11px;text-transform:uppercase;white-space:nowrap;position:sticky;top:0;background:#111827">${c[0]}</th>`).join('')}</tr></thead>
      <tbody>${P.map(r => `<tr>${C.cols.map(c => `<td style="padding:7px 8px;border-bottom:1px solid #ffffff10;vertical-align:top">${c[1](r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    corpo = nav + corpo + (pags > 1 ? nav : '');
  }
  const sub = D && !D.sem_dado ? [D.fonte && D.fonte.arquivo, hr(D.fonte), D.vendas_lido ? 'vendas lidas ' + D.vendas_lido : ''].filter(Boolean).map(esc).join(' · ') : '';
  const foco = document.activeElement && document.activeElement.id === 'detBusca';
  o.innerHTML = `<div style="background:#111827;color:#e5e7eb;border-radius:14px;max-width:${C.cols && C.cols.length > 6 ? 1180 : 900}px;width:100%;max-height:90vh;display:flex;flex-direction:column;overflow:hidden">
    <div style="padding:14px 16px 6px;border-bottom:1px solid #ffffff14">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><h3 style="margin:0;font-size:17px">${C.tit}${S.conta ? ' · ' + S.conta : ''}</h3>
        <button type="button" onclick="abrirDet.fechar()" style="background:#374151;color:#fff;border:0;border-radius:8px;padding:7px 14px;cursor:pointer;font-weight:700">fechar</button></div>
      <div style="font-size:11.5px;opacity:.55;margin-top:3px">${sub}</div>
      ${D && D.nota ? `<div style="font-size:11.5px;opacity:.5;margin-top:2px">ℹ ${esc(D.nota)}</div>` : ''}
      ${topo}
      ${L.length ? `<input id="detBusca" type="search" placeholder="buscar (MLB, SKU, texto…)" value="${esc(S.busca)}" style="width:100%;box-sizing:border-box;margin:6px 0 8px;background:#0b0e14;border:1px solid #ffffff22;color:#e5e7eb;border-radius:9px;padding:9px 11px;font-size:16px">` : ''}
    </div>
    <div style="overflow:auto;padding:4px 16px 16px;-webkit-overflow-scrolling:touch">${corpo}</div></div>`;
  const i = document.getElementById('detBusca');
  if (i){ i.oninput = () => { S.busca = i.value; S.pag = 0; clearTimeout(i._t); i._t = setTimeout(render, 180); }; if (foco){ i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
}

abrirDet.conta = c => { S.conta = c; S.d = null; S.pag = 0; render(); carregar(); };
abrirDet.contaF = c => { S.contaF = c; S.pag = 0; render(); };
abrirDet.aba = a => { S.aba = a; S.pag = 0; render(); };
abrirDet.pag = d => { S.pag = Math.max(0, S.pag + d); render(); const b = document.querySelector('#modalDet > div > div:last-child'); if (b) b.scrollTop = 0; };
abrirDet.fechar = fechar;
window.abrirDet = abrirDet;
})();
