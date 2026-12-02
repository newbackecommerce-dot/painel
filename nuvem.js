// M210 (02/12, BANCO ÚNICO 4) — PAINEL NA NUVEM: login do Daniel (Supabase Auth) + dados direto do Supabase (funções public.painel_*).
// Nada de service key aqui: só a chave "anon" (pública por natureza) + a sessão do Daniel. O banco decide quem pode (artfix.painel_acesso).
import {createClient} from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';

const CFG = window.ARTFIX_CFG || {};
const LOCAL = !!CFG.teste_local;                 // só no teste do Mac (servidor de teste); nunca no ar
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const sb = (!LOCAL && CFG.url && CFG.anon) ? createClient(CFG.url, CFG.anon, {auth: {persistSession: true, detectSessionInUrl: true}}) : null;

// ---------------------------------------------------------------- entrar / sair
function mostraEntrar(msg) {
  $('entrar').style.display = 'grid'; $('carregando').style.display = 'none';
  if (msg) $('eMsg').textContent = msg;
}
async function sessao() {
  if (LOCAL) return {local: true};
  if (!sb) { mostraEntrar('Painel sem configuração (config.js: url e anon do Supabase).'); return null; }
  const {data} = await sb.auth.getSession();
  if (!data.session) { mostraEntrar(''); return null; }
  $('entrar').style.display = 'none';
  return data.session;
}
// 02/12: entrar por CÓDIGO do e-mail (funciona em qualquer aparelho, sem depender de link/redirecionamento).
// O link do e-mail continua valendo como reserva (detectSessionInUrl). Erro que volta na URL (#error=…) aparece na tela.
(() => {
  const h = new URLSearchParams((location.hash || '').replace(/^#/, '') || location.search.replace(/^\?/, ''));
  if (h.get('error') || h.get('error_code')) {
    const cod = h.get('error_code') || h.get('error');
    const txt = {otp_expired: 'o link expirou ou já foi usado — peça um código novo'}[cod] || (h.get('error_description') || cod);
    setTimeout(() => mostraEntrar('O link do e-mail não serviu: ' + txt + '.'), 0);
    history.replaceState(null, '', location.pathname);
  }
})();
// 02/12: 1ª opção = e-mail + SENHA (não gasta e-mail; o Supabase limita poucos e-mails por hora)
$('eSenhaBt').addEventListener('click', async () => {
  if (!sb) return;
  const email = $('eEmail').value.trim(), password = $('eSenha').value;
  if (!email || !password) { $('eMsg').textContent = 'Digite o e-mail e a senha.'; return; }
  $('eSenhaBt').disabled = true; $('eMsg').textContent = 'Entrando…';
  const {error} = await sb.auth.signInWithPassword({email, password});
  $('eSenhaBt').disabled = false;
  if (error) { $('eMsg').textContent = 'Não entrou: ' + (/invalid/i.test(error.message) ? 'e-mail ou senha errados' : error.message); return; }
  $('eSenha').value = ''; $('entrar').style.display = 'none'; window.__busca && window.__busca();
});
$('eSenha').addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); $('eSenhaBt').click(); } });
let ETAPA = 'email';
$('eForm').addEventListener('submit', async ev => {
  ev.preventDefault();
  if (!sb) return;
  const email = $('eEmail').value.trim();
  if (!email) return;
  $('eBt').disabled = true;
  if (ETAPA === 'email') {
    $('eMsg').textContent = 'Enviando o código…';
    const {error} = await sb.auth.signInWithOtp({email, options: {shouldCreateUser: false}});
    $('eBt').disabled = false;
    if (error) { $('eMsg').textContent = 'Não deu: ' + error.message; return; }
    ETAPA = 'codigo'; $('eCod').style.display = ''; $('eCod').focus(); $('eBt').textContent = 'Entrar';
    $('eMsg').textContent = 'Pronto: digite o código que chegou no seu e-mail (vale por alguns minutos).';
  } else {
    const token = $('eCod').value.replace(/\D/g, '');
    if (token.length < 6) { $('eBt').disabled = false; $('eMsg').textContent = 'O código tem 6 números (ou mais).'; return; }
    $('eMsg').textContent = 'Conferindo…';
    const {error} = await sb.auth.verifyOtp({email, token, type: 'email'});
    $('eBt').disabled = false;
    if (error) { $('eMsg').textContent = 'Código não aceito: ' + error.message; return; }
    $('entrar').style.display = 'none'; window.__busca && window.__busca();
  }
});
$('eNovo').addEventListener('click', ev => { ev.preventDefault();
  ETAPA = 'email'; $('eCod').value = ''; $('eCod').style.display = 'none'; $('eBt').textContent = 'Receber código'; $('eMsg').textContent = '';
});
$('bSair').addEventListener('click', async () => { if (sb) await sb.auth.signOut(); location.reload(); });
if (sb) sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_IN') { $('entrar').style.display = 'none'; window.__busca && window.__busca(); } });

// ---------------------------------------------------------------- chamadas ao banco
async function rpc(nome, args) {
  if (LOCAL) {
    const r = await fetch('/rpc/' + nome, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(args || {}), cache: 'no-store'});
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  const {data, error} = await sb.rpc(nome, args || {});
  if (error) throw new Error(error.message);
  return data;
}

let ULT = null;
async function estado() {
  const s = await sessao(); if (!s) throw Object.assign(new Error('sem sessão'), {quieto: true});
  const d = await rpc('painel_estado');
  if (!d || d.erro) {
    if (d && d.erro === 'sem acesso') mostraEntrar(`O e-mail ${d.email || ''} não tem acesso a este painel.`);
    throw Object.assign(new Error((d && d.erro) || 'vazio'), {quieto: true});
  }
  // arquivos/robôs vêm da última FOTO do Mac: a idade cresce enquanto o Mac estiver desligado
  const fotoMin = d.maquinas?.MAC?.min;
  if (fotoMin != null && d.arquivos) for (const k in d.arquivos) if (typeof d.arquivos[k] === 'number') d.arquivos[k] += fotoMin * 60;
  if (!d.textos) d.textos = {};
  ULT = d; desenha(d);
  return d;
}
window.ARTFIX_NUVEM = {estado};

// ---------------------------------------------------------------- COLUNA ÚNICA (M210b): tudo do 18950 + 18900 ao lado da cidade
// Ao vivo (painel_estado): máquinas, vendas do dia, alertas/travas, contas e login, massa, lançamentos, fila.
// Seções (painel_secoes): calculadas pela máquina ligada (Mac/PC) a cada 5 min (rápidas) / 30 min (vendas_feed, tops).
const ACOES = [['conferir', 'Conferir'], ['abrir_login', 'Abrir login'], ['codigo', 'Digitar código'], ['focar', 'Focar janela'],
               ['pausar', 'Pausar robôs'], ['retomar', 'Retomar robôs']];
const COR = e => !e ? 'cinza' : e === 'ok' || String(e).startsWith('ok') ? 'verde' : e === 'sem login' ? 'vermelho' : 'amarelo';
const hm = s => s ? String(s).replace('T', ' ').slice(11, 16) : '—';
const brl = v => v == null || isNaN(v) ? '—' : 'R$ ' + Number(v).toLocaleString('pt-BR', {maximumFractionDigits: 0});
const dotE = e => `<i class="dot ${e}"></i>`;

// seções da coluna, na ordem. vivo = desenhada do painel_estado; sec = seções do banco que ela mostra
const SECOES = [
  {id: 'alertas', t: '🔴 Alertas, travas e falhas', vivo: true, sec: ['alertas', 'resumo_robo', 'pro_dados']},
  {id: 'falhas', t: 'Falhas e dano medido', vivo: true, sec: []},
  {id: 'contas', t: 'Contas e login', vivo: true, sec: []},
  {id: 'conta100', t: 'Conta 100% — ARTEs no ar / total', sec: ['pro_dados']},
  {id: 'massa', t: 'Massa ao vivo e portão', vivo: true, sec: ['massa']},
  {id: 'lanc', t: 'Lançamentos', vivo: true, sec: ['lancamentos']},
  {id: 'promo', t: 'Promoção, vídeo, kits e rotinas', sec: ['pro_operacao']},
  {id: 'fila', t: 'Fila Ollama (Mac e PC) e agentes', vivo: true, sec: ['agentes_ollama', 'agentes_hoje']},
  {id: 'vendas', t: 'Vendas (visão, feed, tops)', sec: ['visao', 'vendas_feed', 'tops']},
  {id: 'prej', t: 'Prejuízo', sec: ['prejuizo']},
  {id: 'anun', t: 'Anúncios', sec: ['anuncios', 'anuncios_grade']},
  {id: 'prod', t: 'Produtos', sec: ['produtos']},
  {id: 'conc', t: 'Concorrentes', sec: ['concorrentes']},
  {id: 'test', t: 'Testes', sec: ['testes']},
  {id: 'pend', t: 'Pendências do Daniel', sec: ['pendencias']},
  {id: 'saude', t: 'Saúde dos robôs (Mac e PC)', vivo: true, sec: ['resumo_robo', 'pro_dados']},
  {id: 'pub', t: 'Publicações', sec: ['publicacoes']},
  {id: 'relat', t: 'Relatórios', sec: ['relatorios']},
  {id: 'decide', t: 'Decisões', sec: ['decisoes']},
  {id: 'fab', t: 'Fábrica', sec: ['fabrica']},
  {id: 'pc', t: 'PC ao vivo', sec: ['pc_ao_vivo']},
  {id: 'hist', t: 'Arquivos e cargas', sec: ['historico', 'filtros']},
];
const CACHE = {};            // secao → {maquina, quando, min, dados}
let ABERTAS = new Set(['alertas', 'contas']);
try { const a = JSON.parse(localStorage.getItem('nuvem_abertas') || 'null'); if (Array.isArray(a)) ABERTAS = new Set(a); } catch (e) {}
const salvaAbertas = () => { try { localStorage.setItem('nuvem_abertas', JSON.stringify([...ABERTAS])); } catch (e) {} };

// ---- renderizador genérico (garante que NADA do 18950/18900 fica de fora): objeto → chave/valor; lista de objetos → tabela
const LIM = 25;
function val(v) {
  if (v == null || v === '') return '—';
  if (typeof v === 'number') return Number.isInteger(v) ? v.toLocaleString('pt-BR') : v.toLocaleString('pt-BR', {maximumFractionDigits: 2});
  if (typeof v === 'boolean') return v ? 'sim' : 'não';
  if (typeof v === 'object') { const s = JSON.stringify(v); return esc(s.length > 140 ? s.slice(0, 140) + '…' : s); }
  const s = String(v); return esc(s.length > 160 ? s.slice(0, 160) + '…' : s);
}
function tabela(lista, chave) {
  if (!lista.length) return '<p class="vaz">vazio</p>';
  if (typeof lista[0] !== 'object' || lista[0] === null) return '<ul class="lst">' + lista.slice(0, 40).map(x => `<li>${val(x)}</li>`).join('') + '</ul>';
  const cols = [...new Set(lista.slice(0, 6).flatMap(o => Object.keys(o)))].filter(c => !/^(capa_url|imagem|img|thumb)$/i.test(c)).slice(0, 8);
  const linha = o => `<tr>${cols.map(c => `<td>${val(o[c])}</td>`).join('')}</tr>`;
  const mais = lista.length > LIM ? `<button class="bt mini" data-mais="${esc(chave)}">mostrar todos (${lista.length})</button>` : '';
  return `<div class="tw"><table class="tb g"><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${lista.slice(0, LIM).map(linha).join('')}</table></div>${mais}`;
}
function generico(obj, chave = '', nivel = 0) {
  if (Array.isArray(obj)) return tabela(obj, chave);
  if (obj == null || typeof obj !== 'object') return `<p>${val(obj)}</p>`;
  const simples = [], blocos = [];
  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === 'object' && (Array.isArray(v) ? v.length : Object.keys(v).length)) blocos.push([k, v]);
    else simples.push([k, v]);
  }
  let h = simples.length ? '<table class="tb kv">' + simples.map(([k, v]) => `<tr><td>${esc(k)}</td><td><b>${val(v)}</b></td></tr>`).join('') + '</table>' : '';
  for (const [k, v] of blocos) {
    const ch = chave ? chave + '.' + k : k;
    h += nivel >= 2 ? `<h4>${esc(k)}</h4><p class="vaz">${val(v)}</p>` : `<h4>${esc(k)}${Array.isArray(v) ? ` <small>(${v.length})</small>` : ''}</h4>` + generico(v, ch, nivel + 1);
  }
  return h || '<p class="vaz">vazio</p>';
}
const pega = (obj, caminho) => caminho.split('.').reduce((o, k) => o == null ? o : o[k], obj);
function blocoSecao(nome, so) {
  const s = CACHE[nome];
  if (!s) return `<p class="vaz">${esc(nome)}: ainda sem dados no banco.</p>`;
  const d = so ? pega(s.dados, so) : s.dados;
  return `<p class="idade">${esc(nome)}${so ? ' › ' + esc(so) : ''} · ${esc(s.maquina)} · atualizado há ${esc(s.min)} min</p>` + generico(d, nome + (so ? '.' + so : ''));
}

// ---- seções ao vivo (painel_estado)
function maquinas(d) {
  const mac = d.maquinas?.MAC || {}, pc = d.maquinas?.PC || {};
  const mOn = mac.min != null && mac.min <= 5, pOn = pc.min != null && pc.min <= 10;
  return `<div class="maq"><span>${dotE(mOn ? 'verde' : 'vermelho')}Mac ${mOn ? 'ligado' : 'desligado' + (mac.min != null ? ` · foto de ${esc(mac.min)} min` : '')}</span>
    <span>${dotE(pOn ? 'verde' : 'vermelho')}PC ${pOn ? 'ligado' : 'desligado' + (pc.min != null ? ` · sem sinal há ${esc(pc.min)} min` : '')}</span>
    <span>${dotE('verde')}Banco na nuvem</span></div>`;
}
function resumo(d) {
  const n = d.numeros || {}, dia = n.dia || {}, ont = n.ontem || {}, f = d.fila_ia || {};
  const semLogin = (d.contas_ao_vivo?.contas || []).filter(c => c.estado === 'sem login').length;
  const inc = (d.saude?.incidentes_hoje || []).filter(i => !i.fim).length + (d.falhas?.abertas || 0);
  return maquinas(d) + `<div class="mini4">
    <div><span>Vendas hoje</span><b>${brl(dia.v)}</b><i>${esc(dia.p ?? 0)} pedidos · ontem ${brl(ont.v)}</i></div>
    <div><span>Lucro hoje</span><b class="${(dia.m ?? 0) >= 0 ? 'pos' : 'neg'}">${brl(dia.m)}</b><i>${esc(dia.a ?? 0)} abaixo do custo</i></div>
    <div><span>Contas sem login</span><b class="${semLogin ? 'neg' : 'pos'}">${semLogin}</b><i>de ${esc((d.contas_ao_vivo?.contas || []).length)}</i></div>
    <div><span>Problemas abertos</span><b class="${inc ? 'neg' : 'pos'}">${inc}</b><i>${esc(n.publicacoes_erradas ?? '—')} publ. com problema · IA humano ${esc(f.precisa_humano ?? 0)}</i></div></div>`;
}
function vivoAlertas(d) {
  const t = d.travas || [], inc = (d.saude?.incidentes_hoje || []).slice().sort((a, b) => (b.inicio || '').localeCompare(a.inicio || ''));
  const cs = (d.contas_ao_vivo?.contas || []).filter(c => c.estado === 'sem login' || c.estado === 'sem sinal');
  return `<h4>Problemas de hoje (${inc.length})</h4>` + (inc.length ? '<table class="tb">' + inc.slice(0, 15).map(i => `<tr><td>${dotE(i.fim ? 'verde' : 'vermelho')}${esc(hm(i.inicio))}</td><td>${esc(i.robo)}<small>${esc(i.tipo || '')}${i.fim ? ' · resolvido' : ' · em aberto'}</small></td></tr>`).join('') + '</table>' : '<p class="vaz">nenhum</p>')
    + `<h4>Contas sem login / sem sinal (${cs.length})</h4>` + (cs.length ? '<table class="tb">' + cs.map(c => `<tr><td>${esc(c.plataforma)} ${esc(c.conta)}</td><td>${dotE(COR(c.estado))}${esc(c.estado)}</td></tr>`).join('') + '</table>' : '<p class="vaz">nenhuma</p>')
    + `<h4>Travas entre máquinas (agora)</h4>` + (t.length ? '<table class="tb">' + t.map(x => `<tr><td>${esc(x.nome)}</td><td>desde ${esc(hm(x.desde))}<small>${esc(x.app || '')}</small></td></tr>`).join('') + '</table>' : '<p class="vaz">nenhuma trava presa</p>');
}
function vivoFalhas(d) {
  const f = d.falhas || {}, dn = f.dano || {}, L = f.lista || [];
  return `<div class="mini4"><div><span>Abertas</span><b class="${f.abertas ? 'neg' : 'pos'}">${esc(f.abertas ?? 0)}</b><i>de ${esc(f.total ?? 0)} registradas</i></div>
    <div><span>Reincidências</span><b>${esc(f.reincidencias ?? 0)}</b><i>voltaram depois da trava</i></div>
    <div><span>Acessos ML extras</span><b>${val(dn.acessos_ml_extras)}</b><i>${val(dn.anuncios_afetados)} anúncios afetados</i></div>
    <div><span>Horas perdidas</span><b>${val(dn.horas_perdidas)}</b><i>crédito Claude até ${val(dn.credito_claude_pct_max)}%</i></div></div>` +
    (L.length ? '<table class="tb">' + L.map(x => `<tr><td>${dotE(x.status === 'travada' ? 'verde' : x.status === 'reincidiu' ? 'vermelho' : 'amarelo')}${esc(x.chave)}<small>${esc(x.maquina || '')} · ${esc(x.status)}${x.reincidencias ? ' · ' + esc(x.reincidencias) + '× de novo' : ''}</small></td>
      <td>${esc(x.falha)}<small>${esc(x.dano_texto || '')}</small><small>${x.trava ? (x.trava_ligada ? 'trava ligada: ' : 'trava proposta: ') + esc(x.trava) : 'sem trava ainda'}</small></td></tr>`).join('') + '</table>' : '<p class="vaz">nenhuma falha registrada</p>');
}
function vivoContas(d) {
  const cs = d.contas_ao_vivo?.contas || [], peds = d.pedidos_login || [];
  const pOn = d.maquinas?.PC?.min != null && d.maquinas.PC.min <= 10;
  let h = pOn ? '' : `<p class="aviso">PC desligado — os pedidos ficam na fila e rodam quando ele ligar.</p>`;
  h += '<table class="tb"><tr><th>Conta</th><th>Login</th><th></th></tr>' + cs.map(c => `<tr>
      <td><b>${esc(c.plataforma)}</b> ${esc(c.conta)}</td>
      <td>${dotE(COR(c.estado))}${esc(c.estado || '—')}<small>checado ${esc(hm(c.ultima_checagem))}${c.min_sem_login ? ` · sem login há ${esc(c.min_sem_login)} min` : ''}${c.ultima_acao ? ' · ' + esc(c.ultima_acao) : ''}</small></td>
      <td><select data-p="${esc(c.plataforma)}" data-c="${esc(c.conta)}" class="acao"><option value="">ação…</option>${ACOES.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></td></tr>`).join('') + '</table>';
  h += '<h4>Pedidos</h4>' + (peds.length ? '<table class="tb">' + peds.map(p => `<tr><td>${esc(hm(p.criado))}</td><td>${esc(p.plataforma)} ${esc(p.conta)}<small>${esc(p.acao)}</small></td>
      <td>${dotE(p.status === 'feito' ? 'verde' : p.status === 'erro' ? 'vermelho' : p.status === 'na_fila' || p.status === 'executando' ? 'amarelo' : 'cinza')}${esc(p.status)}<small>${esc(p.resposta || '')}</small>
      ${p.tem_imagem ? `<button class="bt mini" data-img="${esc(p.id)}">ver QR/tela</button>` : ''}</td></tr>`).join('') + '</table>' : '<p class="vaz">nenhum pedido ainda</p>');
  return h;
}
function vivoMassa(d) {
  const M = d.massa || [], ic = {'🟢': 'verde', '🔴': 'vermelho', '⏳': 'amarelo'};
  if (!M.length) return '<p class="vaz">nenhuma massa ativa</p>';
  return `<p class="idade">matriz plataforma × conta × SKU · recalculada no banco há ${esc(d.cache?.massa ?? '?')} min</p>` + [...new Set(M.map(m => m.sku))].map(s => `<h4>${esc(s)}</h4><table class="tb">` +
    M.filter(m => m.sku === s).map(m => `<tr><td>${esc(m.plataforma)} ${esc(m.conta)}</td><td>${dotE(ic[m.estado] || 'cinza')}${esc(m.publicados ?? 0)} publ.<small>${esc(m.motivo || m.txt || '')}</small></td></tr>`).join('') + '</table>').join('');
}
function vivoLanc(d) {
  const L = d.lancamentos || [];
  if (!L.length) return '<p class="vaz">nenhum lançamento em andamento</p>';
  return L.map(l => `<div class="lanc"><b>${esc(l.produto || l.id)}</b> <small>${esc(l.estado)} · etapa ${esc(l.etapa_atual)}</small>
    <ol>${(l.etapas || []).map(e => `<li>${dotE(e.estado === 'ok' ? 'verde' : e.estado === 'erro' ? 'vermelho' : e.estado === 'aberta' ? 'amarelo' : 'cinza')}${esc(e.n)}. ${esc(e.nome)} <small>${esc(e.dono || '')} · ${esc(e.estado)}${e.nota ? ' — ' + esc(e.nota) : ''}</small></li>`).join('')}</ol></div>`).join('');
}
function vivoFila(d) {
  const f = d.fila_ia || {}, mot = f.por_motor_24h || {};
  return `<table class="tb kv"><tr><td>Na fila</td><td><b>${esc(f.na_fila ?? 0)}</b></td></tr><tr><td>Rodando</td><td><b>${esc(f.rodando ?? 0)}</b></td></tr>
    <tr><td>Precisa de humano</td><td><b class="${f.precisa_humano ? 'neg' : ''}">${esc(f.precisa_humano ?? 0)}</b></td></tr>
    <tr><td>Feitas em 24 h</td><td><b>${esc(f.feitas_24h ?? 0)}</b><small>${Object.entries(mot).map(([k, v]) => esc(k) + ' ' + esc(v)).join(' · ')}</small></td></tr></table>`;
}
function vivoSaude(d) {
  const R = d.robos || [], c = d.saude?.contagem || {};
  const ord = {vermelho: 0, amarelo: 1, cinza: 2, verde: 3};
  return `<p class="idade">robôs do Mac (foto de ${esc(d.maquinas?.MAC?.min ?? '?')} min) · ${esc(c.verde ?? 0)} verdes, ${esc(c.amarelo ?? 0)} atenção, ${esc(c.vermelho ?? 0)} vermelhos</p><table class="tb">` +
    R.slice().sort((a, b) => (ord[a.sinal] ?? 9) - (ord[b.sinal] ?? 9)).map(r => `<tr><td>${dotE(r.sinal || 'cinza')}${esc(r.robo)}</td><td><small>${esc(r.detalhe || (r.sinal === 'verde' ? 'funcionando' : ''))}</small></td></tr>`).join('') + '</table>';
}

// conteúdo de cada seção
function conteudo(s, d) {
  switch (s.id) {
    case 'alertas': return vivoAlertas(d) + blocoSecao('alertas') + blocoSecao('pro_dados', 'alertas') + blocoSecao('pro_dados', 'alertas_dia') + blocoSecao('pro_dados', 'falhas');
    case 'falhas': return vivoFalhas(d);
    case 'contas': return vivoContas(d);
    case 'conta100': return blocoSecao('pro_dados', 'conta100') + blocoSecao('pro_dados', 'placar');
    case 'massa': return vivoMassa(d) + blocoSecao('massa');
    case 'lanc': return vivoLanc(d) + blocoSecao('lancamentos');
    case 'fila': return vivoFila(d) + blocoSecao('agentes_ollama') + blocoSecao('agentes_hoje');
    case 'saude': return vivoSaude(d) + blocoSecao('resumo_robo') + blocoSecao('pro_dados', 'robos') + blocoSecao('pro_dados', 'frentes');
    default: return s.sec.map(n => blocoSecao(n)).join('');
  }
}
async function carregaSecoes(nomes) {
  const falta = nomes.filter(n => !CACHE[n] || CACHE[n]._t < Date.now() - 120000);
  if (!falta.length) return;
  const r = await rpc('painel_secoes', {p_secoes: falta});
  if (r && !r.erro) for (const [k, v] of Object.entries(r)) CACHE[k] = Object.assign(v, {_t: Date.now()});
}
function montaColuna() {
  $('ladoS').innerHTML = SECOES.map(s => `<details data-s="${s.id}" ${ABERTAS.has(s.id) ? 'open' : ''}><summary>${esc(s.t)}</summary><div class="sc" id="sc_${s.id}"></div></details>`).join('');
  $('ladoS').querySelectorAll('details').forEach(el => el.addEventListener('toggle', () => {
    const id = el.dataset.s; el.open ? ABERTAS.add(id) : ABERTAS.delete(id); salvaAbertas();
    if (el.open) preenche(id);
  }));
}
async function preenche(id) {
  const s = SECOES.find(x => x.id === id), el = $('sc_' + id); if (!s || !el || !ULT) return;
  el.innerHTML = conteudo(s, ULT);
  if (s.sec.length) {
    try { await carregaSecoes(s.sec); el.innerHTML = conteudo(s, ULT); }
    catch (e) { el.insertAdjacentHTML('beforeend', `<p class="aviso">Não carregou: ${esc(e.message)}</p>`); }
  }
}
function desenha(d) {
  $('ladoR').innerHTML = resumo(d);
  ABERTAS.forEach(id => preenche(id));
}
montaColuna();
$('ladoAlca').addEventListener('click', () => $('lado').classList.toggle('alto'));

// "mostrar todos" de uma tabela genérica
$('ladoS').addEventListener('click', ev => {
  const b = ev.target.closest('button[data-mais]'); if (!b) return;
  const [nome, ...rest] = b.dataset.mais.split('.'); const s = CACHE[nome]; if (!s) return;
  const lista = rest.length ? pega(s.dados, rest.join('.')) : s.dados;
  if (!Array.isArray(lista)) return;
  const cols = [...new Set(lista.slice(0, 6).flatMap(o => Object.keys(o || {})))].filter(c => !/^(capa_url|imagem|img|thumb)$/i.test(c)).slice(0, 8);
  b.previousElementSibling.innerHTML = `<table class="tb g"><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${lista.map(o => `<tr>${cols.map(c => `<td>${val(o?.[c])}</td>`).join('')}</tr>`).join('')}</table>`;
  b.remove();
});
// ações de login por conta
$('ladoS').addEventListener('change', async ev => {
  const s = ev.target.closest('select.acao'); if (!s || !s.value) return;
  const acao = s.value, p = s.dataset.p, c = s.dataset.c; s.value = '';
  let codigo = null;
  if (acao === 'codigo') {
    codigo = (prompt(`Código para ${p} ${c} (4 a 12 letras/números):`) || '').trim();
    if (!codigo) return;
  } else if (!confirm(`Pedir "${ACOES.find(a => a[0] === acao)[1]}" na conta ${p} ${c}?`)) return;
  try {
    const r = await rpc('painel_pedir_login', {p_plataforma: p, p_conta: c, p_acao: acao, p_codigo: codigo});
    alert(r.ok ? `Pedido nº ${r.id} na fila. ${r.aviso || ''}` : `Não foi: ${r.erro}`);
    window.__busca && window.__busca();
  } catch (e) { alert('Erro: ' + e.message); }
});
$('ladoS').addEventListener('click', async ev => {
  const b = ev.target.closest('button[data-img]'); if (!b) return;
  try {
    const img = await rpc('painel_imagem_login', {p_id: Number(b.dataset.img)});
    if (!img || !/^data:image\/(png|jpeg|webp);base64,/.test(img)) return alert('Sem imagem.');
    $('qrImg').src = img; $('qr').style.display = 'grid';
  } catch (e) { alert('Erro: ' + e.message); }
});
$('qr').addEventListener('click', () => { $('qr').style.display = 'none'; });
