/* VENDAS · ANÚNCIOS CRIADOS POR NÓS — mesmo bloco no painel principal e no Escritório 3D.
   Dados: GET /api/vendas (painel_pro.py → robos/saida/VENDAS_ANUNCIOS_NOVOS.json + <CONTA>_vendas_desde1911.json). */
(function(){
  const CT = {DBE: ['DBE Vendas', '#4c8dff'], GOLD: ['Newback Gold', '#f2b544'], DECOR: ['New Back Decor', '#a970f0'], HC: ['Home Center', '#2E9E57'],
    JP: ['JP Vendas', '#ff8a3d'], ALIANCA: ['Aliança', '#1fb5c9'], NASCENTE: ['Nascente', '#e95a8a']};
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const n = v => (+v || 0).toLocaleString('pt-BR');
  const brl = v => (+v || 0).toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'});
  const dt = s => s ? `${s.slice(8, 10)}/${s.slice(5, 7)} ${s.slice(11, 16)}` : '';
  const link = m => `<a href="https://produto.mercadolivre.com.br/${esc(String(m).replace(/^MLB/, 'MLB-'))}" target="_blank" rel="noopener noreferrer">${esc(m)}</a>`;
  const css = `.vd{color:var(--tx)}.vd h2{margin:0 0 2px;font-size:18px}.vd .vsub{color:var(--mu);margin-bottom:12px;font-size:12.5px}
.vd .kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-bottom:14px}
.vd .kp div{border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--card)}.vd .kp b{display:block;font-size:22px}.vd .kp span{color:var(--mu);font-size:12px}
.vd h3{font-size:13px;margin:16px 0 6px;text-transform:uppercase;letter-spacing:.04em;color:var(--mu)}
.vd table{width:100%;border-collapse:collapse;font-size:12.5px}.vd th,.vd td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--line);vertical-align:top}
.vd th{color:var(--mu);font-weight:600}.vd td.r,.vd th.r{text-align:right;white-space:nowrap}.vd a{color:#4c8dff}.vd .dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px}
.vd .wrap{overflow-x:auto}.vd .col{display:inline-block;padding:2px 8px;border-radius:999px;background:rgba(255,176,32,.16);color:#c97f00;font-weight:600;font-size:12px}
.vd .vazio{color:var(--mu);padding:8px 0}.vd .canc{opacity:.55;text-decoration:line-through}`;
  function estilo(){ if (document.getElementById('vd-css')) return; const s = document.createElement('style'); s.id = 'vd-css'; s.textContent = css; document.head.appendChild(s); }
  function html(V){
    if (!V || V.coletando) return `<div class="vd"><h2>Vendas dos anúncios criados pela equipe (desde 19/11)</h2><div class="vsub">desde 19/11</div>
      <p><span class="col">coletando</span> O PROGRAMA está lendo as vendas das contas (ciclo a cada 2 h). Os números aparecem aqui assim que o primeiro relatório sair.</p></div>`;
    const T = V.total || {}, ks = Object.keys(CT), faltam = ks.filter(k => !(V.lidas || []).includes(k));
    return `<div class="vd"><h2>Vendas dos anúncios criados pela equipe (desde 19/11)</h2>
    <div class="vsub">Só vendas de anúncios (MLB) criados ou convertidos pela equipe — nada do total geral da conta. Anúncios desde ${esc((V.desde || '').split('-').reverse().join('/'))} · relatório de ${esc(dt(V.gerado))}${faltam.length ? ` · <span class="col">coletando: ${faltam.map(k => esc(k)).join(', ')}</span>` : ' · 7 contas lidas'}</div>
    <div class="kp"><div><b>${n(T.anuncios_criados)}</b><span>anúncios criados</span></div><div><b>${n(T.anuncios_com_venda)}</b><span>já venderam</span></div>
      <div><b>${n(T.pct_com_venda)}%</b><span>com venda</span></div><div><b>${n(T.vendas)}</b><span>vendas</span></div><div><b>${n(T.unidades)}</b><span>unidades</span></div>
      <div><b>${brl(T.valor)}</b><span>faturamento</span></div>${T.canceladas ? `<div><b>${n(T.canceladas)}</b><span>canceladas</span></div>` : ''}</div>
    <h3>Por conta</h3><div class="wrap"><table><tr><th>Conta</th><th class="r">Criados</th><th class="r">Com venda</th><th class="r">%</th><th class="r">Vendas</th><th class="r">Unid.</th><th class="r">Faturamento</th><th>Situação</th></tr>
    ${ks.map(k => { const c = (V.contas || {})[k] || {}, cr = c.anuncios_criados || 0;
      return `<tr><td><span class="dot" style="background:${CT[k][1]}"></span>${esc(CT[k][0])}</td><td class="r">${n(cr)}</td><td class="r">${n(c.anuncios_com_venda)}</td><td class="r">${cr ? n(Math.round(1000 * (c.anuncios_com_venda || 0) / cr) / 10) : 0}%</td>
      <td class="r">${n(c.vendas)}</td><td class="r">${n(c.unidades)}</td><td class="r">${brl(c.valor)}</td><td>${!c.lido_vendas ? '<span class="col">coletando</span>' : (c.vendas ? `${n(c.vendas)} venda${c.vendas > 1 ? 's' : ''} · lido ${esc(dt(c.lido_vendas))}` : `0 vendas até agora · lido ${esc(dt(c.lido_vendas))}`)}</td></tr>`; }).join('')}</table></div>
    <h3>Por produto</h3>${(V.produtos || []).length ? `<div class="wrap"><table><tr><th>Produto</th><th class="r">Anúncios c/ venda</th><th class="r">Vendas</th><th class="r">Unid.</th><th class="r">Faturamento</th></tr>
      ${V.produtos.map(p => `<tr><td>${esc(p.produto)}</td><td class="r">${n(p.anuncios_com_venda)}</td><td class="r">${n(p.vendas)}</td><td class="r">${n(p.unidades)}</td><td class="r">${brl(p.valor)}</td></tr>`).join('')}</table></div>` : '<div class="vazio">nenhuma venda ainda nos anúncios criados</div>'}
    <h3>Ranking · mais vendidos</h3>${(V.ranking || []).length ? `<div class="wrap"><table><tr><th>#</th><th>Conta</th><th>MLB</th><th>Título</th><th class="r">Unid.</th><th class="r">Faturamento</th><th>Última</th></tr>
      ${V.ranking.map((r, i) => `<tr><td>${i + 1}</td><td><span class="dot" style="background:${(CT[r.conta] || ['', '#888'])[1]}"></span>${esc(r.conta)}</td><td>${link(r.mlb)}</td><td>${esc(r.titulo)}</td><td class="r">${n(r.unidades)}</td><td class="r">${brl(r.valor)}</td><td>${esc(dt(r.ultima))}</td></tr>`).join('')}</table></div>` : '<div class="vazio">—</div>'}
    <h3>Lista de vendas</h3>${(V.lista || []).length ? `<div class="wrap"><table><tr><th>Data</th><th>Conta</th><th>MLB</th><th>Título</th><th class="r">Qtd</th><th class="r">Valor</th></tr>
      ${V.lista.map(v => `<tr class="${v.cancelada ? 'canc' : ''}" title="${esc(v.status)}"><td>${esc(dt(v.data))}</td><td>${esc(v.conta)}</td><td>${link(v.mlb)}</td><td>${esc(v.titulo)}</td><td class="r">${n(v.qtd)}</td><td class="r">${brl(v.valor)}</td></tr>`).join('')}</table></div>` : '<div class="vazio">nenhuma venda ainda</div>'}</div>`;
  }
  let ult = 0, cache = null;
  async function render(el, forcar){
    estilo();
    if (!cache) el.innerHTML = html({coletando: true});
    if (forcar || Date.now() - ult > 60000 || !cache){
      try { const r = await fetch('/api/vendas', {cache: 'no-store', headers: {'X-Painel': '1'}});
        if (r.status === 401){ el.innerHTML = `<div class="vd"><h2>Vendas dos anúncios criados pela equipe (desde 19/11)</h2><p>Precisa entrar no painel primeiro. <a href="/">Abrir o painel e entrar</a> e depois voltar para <a href="/vendas">/vendas</a>.</p></div>`; return; }
        if (r.ok){ cache = await r.json(); ult = Date.now(); } } catch(e){}
    }
    el.innerHTML = html(cache);
  }
  window.Vendas = {render};
})();
