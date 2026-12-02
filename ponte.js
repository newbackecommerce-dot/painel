// M210c (02/12, BANCO ÚNICO 4): PONTE do Painel Pro para a nuvem. O HTML/CSS/JS do Painel Pro é o ORIGINAL (não redesenhado);
// esta ponte só responde às chamadas "/api/..." dele com os dados do Supabase e grava os botões em artfix.pedidos_login.
// Carregar DEPOIS de config.js e do supabase-js (UMD) e ANTES do script do painel.
(() => {
  const CFG = window.ARTFIX_CFG || {}, LOCAL = !!CFG.teste_local;
  const sb = (!LOCAL && CFG.url && CFG.anon && window.supabase) ? window.supabase.createClient(CFG.url, CFG.anon, {auth: {persistSession: true, detectSessionInUrl: true}}) : null;
  const real = window.fetch.bind(window);
  const J = (obj, status = 200, h = {}) => new Response(JSON.stringify(obj), {status, headers: Object.assign({'content-type': 'application/json'}, h)});
  // M210e: pro.html?so=anuncios = só a lista "Anúncios criados" (aba do painel simples); o resto da página fica escondido
  const SO = new URLSearchParams(location.search).get('so');
  if (SO === 'anuncios') {
    const st = document.createElement('style');
    st.textContent = 'html.so body>*:not(#modalDet):not(#modalRot){display:none!important} html.so #modalDet{position:fixed!important;inset:0!important}';
    document.head.appendChild(st); document.documentElement.classList.add('so');
    const abre = () => { if (typeof window.abrirDet === 'function' && !document.getElementById('modalDet')?.offsetParent) { try { window.abrirDet('anuncios', ''); } catch (e) {} } };
    window.addEventListener('load', () => { abre(); setInterval(abre, 3000); });
  }
  const CONTA = {HC: 'HOMECENTER'};                       // nome do card → nome no banco
  const DE = Object.fromEntries(Object.entries(CONTA).map(([a, b]) => [b, a]));

  async function rpc(nome, args) {
    if (LOCAL) { const r = await real('/rpc/' + nome, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(args || {})}); return r.json(); }
    const {data, error} = await sb.rpc(nome, args || {}); if (error) throw new Error(error.message); return data;
  }
  async function email() {
    if (LOCAL) return 'teste local';
    if (!sb) return null;
    const {data} = await sb.auth.getSession(); return data.session ? data.session.user.email : null;
  }
  // cache curto: o painel original pergunta a cada 5 s; o banco responde no máximo a cada 15 s
  const cache = {};
  async function comCache(chave, seg, fn) {
    const c = cache[chave];
    if (c && Date.now() - c.t < seg * 1000) return c.v;
    if (c && c.p) return c.p;
    const p = fn().then(v => { cache[chave] = {t: Date.now(), v}; return v; }).catch(e => { delete cache[chave]; throw e; });
    cache[chave] = Object.assign(c || {t: 0}, {p}); return p;
  }
  const vivo = () => comCache('vivo', 15, () => rpc('painel_estado'));
  const secao = (nome, seg = 20) => comCache('s_' + nome, seg, async () => { const r = await rpc('painel_secoes', {p_secoes: [nome]}); return r && r[nome] ? r[nome] : null; });

  async function estado() {
    const [s, v] = await Promise.all([secao('pro_dados', 15), vivo()]);
    if (v && v.erro) return J({erro: v.erro}, 401);
    const D = Object.assign({}, (s && s.dados) || {});
    D.versao = 'nuvem'; D.tela_no_ar = false;             // a imagem ao vivo das janelas só existe na rede do PC
    D.hora = (v.agora || '').slice(11, 19) + ' · nuvem · dados do ' + (s ? s.maquina + ' há ' + s.min + ' min' : 'banco');
    const cs = (v.contas_ao_vivo && v.contas_ao_vivo.contas) || [];
    // sem o Painel Pro do PC gravando (status vazio), os cards usam o login AO VIVO do banco (v_contas_ao_vivo)
    if (!D.status || !D.status.contas) {
      D.status = Object.assign({robos: []}, D.status || {}, {contas: {}}); D.tela = D.tela || {};
      for (const c of cs.filter(x => x.plataforma === 'ML')) {
        const k = DE[c.conta] || c.conta;
        if (c.estado && c.estado !== 'sem sinal') D.status.contas[k] = {};
        if (c.estado === 'sem login') D.tela[k] = Object.assign({}, D.tela[k], {aba_trava: 0, url_trava: '/login', motivo_trava: 'sem login desde ' + String(c.sem_login_desde || '').slice(11, 16)});
      }
    }
    window.__NUVEM_VIVO = v;
    setTimeout(enfeita, 50);
    return J(D);
  }
  // pedidos de login no card (status + QR/tela devolvidos pelo PC) e aviso de PC desligado
  const IMG = {};
  async function enfeita() {
    const v = window.__NUVEM_VIVO; if (!v) return;
    const pcOn = v.maquinas && v.maquinas.PC && v.maquinas.PC.min != null && v.maquinas.PC.min <= 10;
    const b = document.getElementById('banner');
    if (b && !pcOn) { b.textContent = 'PC desligado — os pedidos de login ficam na fila e rodam quando ele ligar.'; b.style.display = 'block'; }
    const visto = new Set();
    for (const p of (v.pedidos_login || [])) {
      const k = DE[p.conta] || p.conta; if (visto.has(k)) continue; visto.add(k);
      const card = document.getElementById('c-' + k); if (!card) continue;
      let el = card.querySelector('.nuvem-ped');
      if (!el) { el = document.createElement('div'); el.className = 'nuvem-ped'; el.style.cssText = 'margin:8px 12px;padding:8px 10px;border-radius:10px;background:rgba(76,141,255,.12);font-size:12.5px'; card.appendChild(el); }
      el.textContent = `Pedido ${String(p.criado || '').slice(11, 16)}: ${p.acao} — ${p.status}${p.resposta ? ' · ' + p.resposta : ''}`;
      if (p.tem_imagem) {
        try {
          if (!IMG[p.id]) IMG[p.id] = await rpc('painel_imagem_login', {p_id: p.id});
          if (IMG[p.id] && /^data:image\/(png|jpeg|webp);base64,/.test(IMG[p.id])) {
            const im = document.createElement('img'); im.src = IMG[p.id]; im.alt = 'QR / tela da conta'; im.style.cssText = 'display:block;max-width:100%;margin-top:8px;border-radius:8px;background:#fff';
            el.appendChild(im);
          }
        } catch (e) {}
      }
    }
  }
  async function acao(tipo, k, corpo) {
    const r = await rpc('painel_pedir_login', {p_plataforma: 'ML', p_conta: CONTA[k] || k, p_acao: tipo, p_codigo: corpo && corpo.codigo ? String(corpo.codigo) : null});
    delete cache.vivo;
    return J(r.ok ? {ok: true, msg: `Pedido nº ${r.id} na fila. ${r.aviso || ''}`} : {ok: false, msg: r.erro || 'não foi'});
  }
  const dadosDe = async (nome, vazio) => { const s = await secao(nome, 60); return J(s && s.dados != null ? s.dados : vazio); };

  window.fetch = async (url, opt = {}) => {
    if (typeof url !== 'string' || !url.startsWith('/') || url.startsWith('/rpc/')) return real(url, opt);
    const u = new URL(url, location.origin), p = u.pathname, metodo = (opt.method || 'GET').toUpperCase();
    try {
      if (p === '/api/login') {
        const b = JSON.parse(opt.body || '{}');
        if (LOCAL) return J({ok: true, u: 'teste local', papel: 'admin'});
        if (!sb) return J({ok: false, msg: 'painel sem configuração'});
        const {error} = await sb.auth.signInWithPassword({email: String(b.usuario || '').trim(), password: b.senha || ''});
        if (error) return J({ok: false, msg: /invalid/i.test(error.message) ? 'e-mail ou senha errados' : error.message});
        return J({ok: true, u: String(b.usuario).trim(), papel: 'admin'});
      }
      const eu = await email();
      if (p === '/api/eu') return eu ? J({u: eu, papel: 'admin'}) : J({}, 401);
      if (!eu) return J({}, 401);
      if (p === '/api/sair') { if (sb) await sb.auth.signOut(); return J({ok: true}); }
      if (p === '/api/estado') return SO ? J({versao: 'nuvem', status: null}) : await estado();
      if (p === '/api/operacao') return await dadosDe('pro_operacao', {});
      if (p === '/api/placar7') return await dadosDe('pro_placar7', {});
      if (p === '/api/vendas') return await dadosDe('pro_vendas', {});
      if (p === '/api/diario') return await dadosDe('pro_diario', {});
      if (p === '/api/operacao/detalhe') return await dadosDe(`pro_det_${u.searchParams.get('tipo') || ''}_${u.searchParams.get('conta') || 'TODAS'}`, {sem_dado: true, motivo: 'ainda sem dados na nuvem (atualiza a cada 30 min)'});
      if (p.startsWith('/api/abas/')) return J([]);
      const m = p.match(/^\/api\/(conferir|codigo|focar|pausar|retomar)\/([A-Za-z0-9_.-]+)$/);
      if (m && metodo === 'POST') return await acao(m[1], m[2].toUpperCase(), opt.body ? JSON.parse(opt.body) : null);
      if (p.startsWith('/quadro/') || p.startsWith('/tela/')) return new Response(null, {status: 204});
      return J({erro: 'não existe na nuvem'}, 404);
    } catch (e) { return J({ok: false, msg: String(e.message || e)}, 500); }
  };

  // links e textos: mesmas posições do painel original; o Escritório 3D dá lugar à CIDADE; extras entram no fim
  const MAPA = {'/vendas': 'vendas.html', '/banco': 'banco.html', '/escritorio': 'cidade.html', '/estrutura': 'estrutura.html', '/': 'pro.html', '/index.html': 'pro.html'};
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('a[href^="/"]').forEach(a => { const h = a.getAttribute('href'); if (MAPA[h]) { a.setAttribute('href', MAPA[h]); if (h === '/escritorio') a.textContent = 'Cidade 3D'; } });
    const lu = document.getElementById('lg-u'); if (lu) { lu.placeholder = 'e-mail'; lu.type = 'email'; lu.autocomplete = 'email'; }
    const lp = document.getElementById('lg-p'); if (lp) lp.textContent = 'Entre com o seu e-mail e a senha do painel.';
    const nav = document.querySelector('nav.vtabs');
    if (nav) { const a = document.createElement('button'); a.type = 'button'; a.textContent = '➕ Falhas · Fila Ollama · Banco'; a.onclick = () => { location.href = 'banco.html'; }; nav.appendChild(a); }
    // celular: os cards das contas (login) abrem primeiro
    if (innerWidth < 760) setTimeout(() => { const t = document.querySelector('nav.vtabs button[data-v="contas"]'); if (t) t.click(); }, 0);
    const f = document.querySelector('footer'); if (f) f.textContent = 'Painel na nuvem: os botões (conferir, código, focar, pausar, retomar) entram na fila e o PC executa. A imagem ao vivo das janelas só aparece na rede do PC; o QR/tela que o PC devolver aparece no card.';
  });
})();
