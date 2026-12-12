'use strict';
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\u0022/g,'&quot;').replace(/\u0027/g,'&#39;');
const slug=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,48);
const store={get(k){try{return localStorage.getItem(k)||''}catch(e){return ''}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const KEY='nimbo.chave';
const app=$('#app');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const fmt=d=>d?new Date(d).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'';
const I=(n,s=18,c='')=>`<i data-lucide='${n}' class='lu ${c}' style='width:${s}px;height:${s}px'></i>`;
const ICONES=[['1f680','Foguete'],['1f4e6','Caixa'],['1f4b0','Dinheiro'],['1f4da','Livros'],['1f4a1','Ideia'],['1f3cb','Treino'],['1f6d2','Compras'],['1f355','Comida'],['1f3ae','Jogos'],['1f3a7','Musica'],['1f4c5','Agenda'],['1f511','Chaves'],['1f33f','Plantas'],['1f9ea','Testes'],['1f465','Pessoas'],['2b50','Favoritos']];
const ico=(c,s=28)=>`<img class='ico' width='${s}' height='${s}' src='https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/svg/${esc(c)}.svg' alt='' loading='lazy'>`;
const tile=(c,s=48)=>`<span class='tile' style='--s:${s}px'>${ico(c,Math.round(s*.55))}</span>`;
const picker=sel=>ICONES.map(([c,n])=>`<button type='button' class='pk${c===sel?' on':''}' data-act='pickIcon' data-c='${c}' title='${n}' aria-label='${n}'>${ico(c,26)}</button>`).join('');
const head=(t,sub,acoes,icone)=>`<header class='head'><div><p class='eyebrow'>${icone?I(icone,15):''}${esc(sub||'')}</p><h1>${esc(t)}</h1></div><div class='row'>${acoes||''}</div></header>`;
const vazio=(ic,t,p,btn)=>`<div class='vazio'><div class='big-ic'>${I(ic,30)}</div><h2>${esc(t)}</h2><p class='mut'>${esc(p)}</p>${btn||''}</div>`;
const validIp=v=>/^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/.test(v)||(/^[0-9a-fA-F:]+$/.test(v)&&v.includes(':'));
let N={},S={},T={},IT={},tm;

/* ---------- icones, efeitos ---------- */
let icoPend=false;
function paintIcons(){if(icoPend||!window.lucide)return;icoPend=true;requestAnimationFrame(()=>{icoPend=false;try{lucide.createIcons()}catch(e){}})}
new MutationObserver(paintIcons).observe(document.body,{childList:true,subtree:true});
window.addEventListener('load',paintIcons);
document.addEventListener('pointerdown',e=>{
  const b=e.target.closest&&e.target.closest('.btn,.pk,.nav');if(!b||b.disabled)return;
  const r=b.getBoundingClientRect(),d=Math.max(r.width,r.height);
  const s=document.createElement('span');s.className='ripple';s.style.cssText=`width:${d}px;height:${d}px;left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px`;
  b.style.position=b.style.position||'relative';b.appendChild(s);setTimeout(()=>s.remove(),700);
});
document.addEventListener('pointermove',e=>{const c=e.target.closest&&e.target.closest('.spot');if(!c)return;const r=c.getBoundingClientRect();c.style.setProperty('--mx',(e.clientX-r.left)+'px');c.style.setProperty('--my',(e.clientY-r.top)+'px')});
function countUp(){document.querySelectorAll('[data-count]').forEach(el=>{const to=+el.dataset.count,t0=performance.now(),d=900;(function f(t){const p=Math.min(1,(t-t0)/d);el.textContent=Math.round(to*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(f)})(t0)})}
async function busy(el,fn){if(el)el.classList.add('loading');try{return await fn()}finally{if(el)el.classList.remove('loading')}}

/* ---------- api ---------- */
async function api(method,path,body){
  const r=await fetch('/api'+path,{method,headers:{'content-type':'application/json','x-api-key':store.get(KEY)},body:body===undefined?undefined:JSON.stringify(body)});
  const t=await r.text();let d={};try{d=t?JSON.parse(t):{}}catch(e){}
  if(!r.ok){const e=new Error(d.mensagem||('Erro '+r.status+(r.status===404?' (rota não encontrada na API)':'')));e.status=r.status;throw e}
  return d;
}
async function apiR(m,p,b,n=5){for(let i=0;;i++){try{return await api(m,p,b)}catch(e){if(e.status===404&&i<n-1){await wait(700);continue}throw e}}}
function toast(msg,tipo='ok'){const el=document.createElement('div');el.className='toast '+tipo;el.innerHTML=`${I(tipo==='ok'?'circle-check':'circle-alert',20)}<span></span>`;el.querySelector('span').textContent=msg;$('#toasts').appendChild(el);setTimeout(()=>{el.classList.add('sai');setTimeout(()=>el.remove(),320)},3800)}
function modal(html,wide){closeModal();const o=document.createElement('div');o.className='overlay';o.innerHTML=`<div class='modal${wide?' wide':''}' role='dialog' aria-modal='true'>${html}</div>`;document.body.appendChild(o);o.addEventListener('mousedown',e=>{if(e.target===o)closeModal()});const f=o.querySelector('input:not([type=checkbox]),select,textarea');if(f)setTimeout(()=>f.focus(),60);return o}
function closeModal(){const o=document.querySelector('.overlay');if(o)o.remove()}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
function confirmar(titulo,texto,rotulo,perigo){return new Promise(res=>{const o=modal(`<h3>${esc(titulo)}</h3><p class='mut'>${esc(texto)}</p><div class='row end'><button class='btn' data-x='n'>Cancelar</button><button class='btn ${perigo?'danger':'primary'}' data-x='s'>${esc(rotulo||'Confirmar')}</button></div>`);o.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b)return;closeModal();res(b.dataset.x==='s')})})}

function shell(inner,ativo){
  const nav=[['/','Clusters','clusters','layers'],['/docs','API e rotas','docs','book-open'],['/status','Status','status','activity']];
  return `<div class='shell'><aside class='side'><a class='brand' href='#/'><img src='/logo.svg' alt='' width='40' height='34'><span>nimbo</span></a><nav>${nav.map(([h,n,k,i])=>`<a class='nav${ativo===k?' on':''}' href='#${h}'>${I(i,18)}${n}</a>`).join('')}</nav><div class='grow'></div><button class='nav' data-act='sair'>${I('log-out',18)}Sair</button></aside><main class='main'>${inner}</main></div>`;
}
const skel=`<div class='grid'>${"<div class='card sk-card'></div>".repeat(3)}</div>`;

/* ---------- login ---------- */
function vLogin(){
  app.innerHTML=`<div class='login'><form class='card' id='fLogin'><a class='brand' href='#/'><img src='/logo.svg' alt='' width='52' height='44'><span>nimbo</span></a><p class='mut'>Seu banco de dados pessoal, guardado no GitHub.</p><label>Chave mestra<span class='inp'>${I('key-round',17)}<input name='chave' type='password' class='mono' autocomplete='current-password' placeholder='NIMBO_API_KEY' required><button type='button' class='eye' data-act='olho' aria-label='mostrar'>${I('eye',17)}</button></span></label><p class='err' id='loginErr'></p><button class='btn primary go'>Entrar ${I('arrow-right',17)}</button></form></div>`;
  const i=$('#fLogin input');if(i)setTimeout(()=>i.focus(),80);
}

/* ---------- clusters ---------- */
async function vClusters(_,vivo){
  const topo=head('Clusters','Seus dados no GitHub',`<a class='btn primary add' href='#/novo'>${I('plus',17)}Novo cluster</a>`,'layers');
  app.innerHTML=shell(topo+skel,'clusters');
  const {clusters}=await api('GET','/clusters');if(!vivo())return;
  const tt=clusters.reduce((a,c)=>a+c.tabelas,0),ii=clusters.reduce((a,c)=>a+c.ips.length,0);
  const stats=`<div class='stats stg'>${[['layers','clusters',clusters.length],['table-2','tabelas',tt],['shield-check','IPs autorizados',ii]].map(([ic,l,n],k)=>`<div class='card stat' style='--i:${k}'><span class='ib'>${I(ic,22)}</span><div><div class='n' data-count='${n}'>0</div><div class='l'>${l}</div></div></div>`).join('')}</div>`;
  const corpo=clusters.length?`<div class='grid stg'>${clusters.map((c,k)=>`<a class='card cl spot' style='--i:${k+3}' href='#/c/${esc(c.id)}'>${I('arrow-up-right',20,'go')}${tile(c.icone,56)}<div><h3>${esc(c.nome)}</h3><p class='mut mono' style='font-size:12.5px'>${esc(c.id)}</p></div><div class='meta'><span>${I('table-2',15)}${c.tabelas} ${c.tabelas===1?'tabela':'tabelas'}</span><span>${I('shield-check',15)}${c.ips.length} ${c.ips.length===1?'IP':'IPs'}</span></div></a>`).join('')}</div>`:vazio('layers','Nenhum cluster ainda','Um cluster é uma pasta no GitHub com suas tabelas, senha e regras de acesso.',`<a class='btn primary add' href='#/novo'>${I('plus',17)}Criar o primeiro cluster</a>`);
  app.innerHTML=shell(topo+(clusters.length?stats:'')+corpo,'clusters');
  countUp();
}

/* ---------- criar cluster (assistente) ---------- */
const STEPS=['Identidade','Segurança','Tabelas'];
function meter(v){let s=0;if(v.length>=8)s++;if(v.length>=12)s++;if(/[A-Z]/.test(v)&&/[a-z]/.test(v))s++;if(/\d/.test(v)&&/[^A-Za-z0-9]/.test(v))s++;return s}
function wzStep(){
  const s=N.step;
  if(s===0)return `<section class='card'><h2>${I('sparkles',21)}Identidade</h2><p class='mut'>Como esse cluster vai se chamar e qual ícone usar.</p><label>Nome do cluster<span class='inp'>${I('folder-open',17)}<input name='nome' value='${esc(N.nome)}' maxlength='48' placeholder='meu-negocio' class='mono' autocomplete='off'></span></label><p class='hint'>Vira a pasta: clusters/<b id='slugPrev'>${esc(slug(N.nome)||'meu-negocio')}</b></p><div class='pick'>${picker(N.icone)}</div></section>`;
  if(s===1){const m=meter(N.senha);return `<div class='col'><section class='card'><h2>${I('lock',21)}Senha de acesso</h2><p class='mut'>Pedida nas chamadas externas deste cluster. Guardada só como hash.</p><label>Senha<span class='inp'>${I('key-round',17)}<input name='senha' type='password' value='${esc(N.senha)}' class='mono' autocomplete='new-password'><button type='button' class='eye' data-act='olho' aria-label='mostrar'>${I('eye',17)}</button></span></label><div class='meter' id='meter'>${[0,1,2,3].map(i=>`<i class='${i<m?'on':''}'></i>`).join('')}<span class='hint' id='meterTxt'>${N.senha?['Fraca','Razoável','Boa','Forte','Forte'][m]+' · guardada só como hash':'Mínimo de 8 caracteres'}</span></div></section><section class='card'><h2>${I('shield-check',21)}IPs autorizados</h2><p class='mut'>Só esses endereços acessam o cluster por fora do painel.</p><div class='row nw' style='margin-top:16px'><input id='ipIn' class='mono' placeholder='189.40.12.77 ou 203.0.113.0/24'><button type='button' class='btn add' data-act='addIp'>${I('plus',17)}Adicionar</button></div><button type='button' class='btn-link' data-act='meuIp'>${I('wifi',15)}Usar meu IP atual</button><div id='ipList' class='list'></div></section></div>`}
  return `<div class='col'><section class='card'><h2>${I('table-2',21)}Tabelas iniciais</h2><p class='mut'>Opcional. Dá para criar depois.</p><div class='row nw' style='margin-top:16px'><input id='tbIn' placeholder='clientes'><button type='button' class='btn add' data-act='addTb'>${I('plus',17)}Adicionar</button></div><div id='tbList' class='chips'></div></section><section class='card'><h2>${I('check',21)}Revisão</h2><div class='list'><div class='item'><span class='mut'>Cluster</span><b class='mono'>${esc(slug(N.nome))}</b></div><div class='item'><span class='mut'>IPs autorizados</span><b>${N.ips.length}</b></div><div class='item'><span class='mut'>Tabelas</span><b>${N.tabelas.length}</b></div></div></section></div>`;
}
function wzPrev(){const t=N.tabelas.length;return `<div class='card cl spot'>${tile(N.icone,56)}<div><h3>${esc(N.nome.trim()||'meu-negocio')}</h3><p class='mut mono' style='font-size:12.5px'>${esc(slug(N.nome)||'meu-negocio')}</p></div><div class='meta'><span>${I('table-2',15)}${t} ${t===1?'tabela':'tabelas'}</span><span>${I('shield-check',15)}${N.ips.length} ${N.ips.length===1?'IP':'IPs'}</span></div></div><p class='hint' style='text-align:center'>Prévia do card na tela inicial</p>`}
function wzDraw(rev){
  const s=N.step;
  $('#stp').innerHTML=STEPS.map((n,i)=>`<div class='st${i<s?' done':''}${i===s?' on':''}'><span>${i<s?I('check',15):i+1}</span><b>${n}</b></div>${i<STEPS.length-1?`<i class='ln${i<s?' done':''}'></i>`:''}`).join('');
  const b=$('#wzBody');b.innerHTML=wzStep();b.className=rev?'slide rev':'slide';
  $('#wzNav').innerHTML=(s>0?`<button class='btn back' data-act='wzBack'>${I('arrow-left',17)}Voltar</button>`:`<a class='btn' href='#/'>Cancelar</a>`)+(s<2?`<button class='btn primary go' data-act='wzNext'>Continuar ${I('arrow-right',17)}</button>`:`<button class='btn primary go' data-act='wzCriar'>Criar cluster ${I('rocket',17)}</button>`);
  $('#prev').innerHTML=wzPrev();
  paintIps();paintTbs();
}
function vNovo(){
  N={step:0,icone:'1f4e6',nome:'',senha:'',ips:[],tabelas:[]};IT=N;
  app.innerHTML=shell(`${head('Criar cluster','Clusters / Novo',null,'plus')}<div class='wz'><div><div class='stepper' id='stp'></div><div id='wzBody'></div><div class='row end' id='wzNav'></div></div><aside class='prev' id='prev'></aside></div>`,'clusters');
  wzDraw();
}
const ipState=()=>$('#wzBody')?N.ips:S.ips;
function paintIps(){const l=$('#ipList');if(!l)return;const a=ipState();l.innerHTML=a.length?a.map((ip,i)=>`<div class='item'><span class='mono'>${esc(ip)}</span><button type='button' class='btn-link rd' data-act='rmIp' data-i='${i}'>${I('trash-2',15)}Remover</button></div>`).join(''):"<p class='hint'>Nenhum IP. Sem IPs, só a chave mestra acessa o cluster.</p>"}
function paintTbs(){const l=$('#tbList');if(!l)return;l.innerHTML=N.tabelas.map((t,i)=>`<span class='chip mono'>${esc(t)}<button type='button' data-act='rmTb' data-i='${i}' aria-label='remover'>${I('x',14)}</button></span>`).join('')}
function sucesso(id){
  const o=document.createElement('div');o.className='done-ov';
  const cores=['#FFB84D','#F2802A','#7CC4FF','#5FD6A4','#B69CFF'];
  let c='';for(let i=0;i<28;i++){const a=Math.random()*Math.PI*2,d=140+Math.random()*220;c+=`<span class='conf' style='--c:${cores[i%5]};--x:${Math.cos(a)*d}px;--y:${Math.sin(a)*d+60}px;--r:${Math.random()*540}deg'></span>`}
  o.innerHTML=`${c}<svg viewBox='0 0 52 52'><circle cx='26' cy='26' r='24'/><path d='M14 27 l8 8 16-17'/></svg><h2>Cluster criado</h2><p class='mut'>Abrindo ${esc(id)}…</p>`;
  document.body.appendChild(o);
  setTimeout(()=>{location.hash='#/c/'+id;setTimeout(()=>o.remove(),250)},1700);
}

/* ---------- cluster ---------- */
const ABAS=[['tabelas','Tabelas','table-2'],['senha','Senha','lock'],['ips','IPs autorizados','shield-check'],['crud','Permissões CRUD','list-checks'],['conectar','Conectar','terminal']];
async function vCluster([id,aba],vivo){
  aba=aba||'tabelas';
  app.innerHTML=shell(skel,'clusters');
  const cl=await apiR('GET','/clusters/'+id);if(!vivo())return;
  S.cl=cl;S.ips=[...(cl.ips||[])];
  const n=cl.tabelas.length;
  const corpo=aba==='tabelas'?tabTabelas(cl):aba==='senha'?tabSenha():aba==='ips'?tabIps():aba==='crud'?tabCrud(cl):tabConectar(cl);
  app.innerHTML=shell(`<div class='crumb'><a href='#/'>Clusters</a>${I('chevron-right',14)}<span>${esc(id)}</span></div><header class='head'><div class='row ttl'>${tile(cl.icone,60)}<h1>${esc(cl.nome)}</h1><span class='badge sky'>${I('table-2',13)}${n} ${n===1?'tabela':'tabelas'}</span></div><div class='row'><button class='btn danger-o' data-act='delCluster'>${I('trash-2',17)}Apagar</button><button class='btn primary add' data-act='novaTabela'>${I('plus',17)}Nova tabela</button></div></header><div class='tabs'>${ABAS.map(([k,t,ic])=>`<a class='${aba===k?'on':''}' href='#/c/${esc(id)}/${k}'>${I(ic,16)}${t}</a>`).join('')}</div><div class='stg'>${corpo}</div>`,'clusters');
  if(aba==='ips')paintIps();
}
const vazioTb=()=>vazio('table-2','Nenhuma tabela','Crie a primeira tabela deste cluster.',`<button class='btn primary add' data-act='novaTabela'>${I('plus',17)}Nova tabela</button>`);
function tabTabelas(cl){
  if(!cl.tabelas.length)return vazioTb();
  return cl.tabelas.map((t,k)=>`<a class='row-card spot' style='--i:${k}' href='#/c/${esc(cl.id)}/t/${esc(t.id)}'>${tile(t.icone,46)}<div><b>${esc(t.nome)}</b><span class='mut mono'>${esc((t.campos||[]).map(c=>c.nome).join(' · ')||'sem campos definidos')}</span></div><span class='badge'>${t.registros} registros</span>${I('chevron-right',18)}</a>`).join('');
}
function tabSenha(){
  return `<section class='card' style='max-width:540px'><h2>${I('lock',21)}Senha do cluster</h2><p class='mut'>Enviada no header x-cluster-password. Trocar invalida a senha antiga.</p><form id='fSenha' autocomplete='off'><label>Nova senha<span class='inp'>${I('key-round',17)}<input name='s1' type='password' class='mono' minlength='8' required autocomplete='new-password'><button type='button' class='eye' data-act='olho' aria-label='mostrar'>${I('eye',17)}</button></span></label><label>Repita a nova senha<span class='inp'>${I('key-round',17)}<input name='s2' type='password' class='mono' minlength='8' required autocomplete='new-password'></span></label><div class='row end'><button class='btn primary'>${I('check',17)}Trocar senha</button></div></form></section>`;
}
function tabIps(){
  return `<section class='card' style='max-width:640px'><h2>${I('shield-check',21)}IPs autorizados</h2><p class='mut'>Aceita IPv4, faixas CIDR (203.0.113.0/24) e IPv6. Lista vazia bloqueia todo acesso externo.</p><div class='row nw' style='margin-top:16px'><input id='ipIn' class='mono' placeholder='189.40.12.77'><button type='button' class='btn add' data-act='addIp'>${I('plus',17)}Adicionar</button></div><button type='button' class='btn-link' data-act='meuIp'>${I('wifi',15)}Usar meu IP atual</button><div id='ipList' class='list'></div><div class='row end'><button class='btn primary' data-act='salvarIps'>${I('check',17)}Salvar IPs</button></div></section>`;
}
function tabCrud(cl){
  if(!cl.tabelas.length)return vazioTb();
  const linhas=cl.tabelas.map(t=>{const p=cl.permissoes[t.id]||{};return `<tr><td class='mono'>${esc(t.id)}</td>${['c','r','u','d'].map(o=>`<td><input type='checkbox' class='cb' data-t='${esc(t.id)}' data-op='${o}'${p[o]?' checked':''}></td>`).join('')}</tr>`}).join('');
  return `<section class='card'><h2>${I('list-checks',21)}Tabelas e permissões</h2><p class='mut'>C criar · R ler · U atualizar · D apagar. Vale para acessos externos (senha + IP). O painel usa a chave mestra, que tem acesso total.</p><div class='tbl-wrap'><table class='tbl'><thead><tr><th>Tabela</th><th>C</th><th>R</th><th>U</th><th>D</th></tr></thead><tbody>${linhas}</tbody></table></div><div class='row end'><button class='btn primary' data-act='salvarCrud'>${I('check',17)}Salvar permissões</button></div></section>`;
}
function tabConectar(cl){
  const base=location.origin+'/api',t=(cl.tabelas[0]&&cl.tabelas[0].id)||'tabela',bs=String.fromCharCode(92);
  S.cmd=['curl '+base+'/clusters/'+cl.id+'/tabelas/'+t+'/registros','  -H \'x-cluster-password: SUA_SENHA\''].join(' '+bs+'\n');
  return `<section class='card'><h2>${I('terminal',21)}Conectar um app ou serviço</h2><p class='mut'>Use a senha do cluster. O IP de quem chama precisa estar autorizado e a tabela precisa permitir a operação.</p><pre><button class='btn sm copy' data-act='copiar'>${I('copy',15)}Copiar</button>${esc(S.cmd)}</pre><p class='hint'>Todas as rotas estão em <a class='btn-link' href='#/docs'>API e rotas</a>.</p></section>`;
}

/* ---------- tabela ---------- */
function fieldInput(c,i,v){
  const nm=`c_${i}`;
  if(c.tipo==='booleano')return `<label>${esc(c.nome)}<span><input type='checkbox' class='cb' name='${nm}'${v?' checked':''}></span></label>`;
  const ty=c.tipo==='numero'?'number':c.tipo==='data'?'date':'text';
  return `<label>${esc(c.nome)}<input name='${nm}' type='${ty}'${c.tipo==='numero'?" step='any'":''} value='${esc(v==null?'':v)}'></label>`;
}
function colunas(){
  const campos=T.meta.campos||[];
  if(campos.length)return campos.map(c=>c.nome);
  return [...new Set(T.data.registros.flatMap(r=>Object.keys(r)))].filter(k=>!['id','criado','atualizado'].includes(k));
}
function cel(v){
  if(v===true)return "<span class='badge gr'>sim</span>";
  if(v===false)return "<span class='badge'>não</span>";
  if(v==null)return "<span class='mut'>—</span>";
  return esc(typeof v==='object'?JSON.stringify(v):v);
}
function paintRegs(){
  const box=$('#regs');if(!box)return;
  const cols=colunas(),d=T.data;
  if(!d.registros.length){box.innerHTML=`<div style='margin-top:20px'>${vazio(T.q?'search-x':'inbox',T.q?'Nada encontrado':'Sem registros',T.q?'Tente outro termo de busca.':(cols.length?'Adicione o primeiro registro.':'Defina os campos da tabela e adicione o primeiro registro.'),T.q?'':`<button class='btn primary add' data-act='abrirReg'>${I('plus',17)}Registro</button>`)}</div>`;return}
  const ini=d.offset+1,fim=d.offset+d.registros.length;
  box.innerHTML=`<div class='tbl-wrap'><table class='tbl'><thead><tr>${cols.map(c=>`<th>${esc(c)}</th>`).join('')}<th>Criado</th><th></th></tr></thead><tbody>${d.registros.map((r,k)=>`<tr style='--i:${k}'>${cols.map(c=>`<td>${cel(r[c])}</td>`).join('')}<td class='mut'>${fmt(r.criado)}</td><td class='act'><button class='btn sm ic' data-act='abrirReg' data-id='${esc(r.id)}' aria-label='Editar'>${I('pencil',15)}</button> <button class='btn sm ic danger-o' data-act='delReg' data-id='${esc(r.id)}' aria-label='Apagar'>${I('trash-2',15)}</button></td></tr>`).join('')}</tbody></table></div><div class='pag'><span>Mostrando ${ini}–${fim} de ${d.total}. Cada alteração vira um commit.</span><span class='row'><button class='btn sm back' data-act='pag' data-d='-1'${d.offset===0?' disabled':''}>${I('chevron-left',15)}Anterior</button><button class='btn sm go' data-act='pag' data-d='1'${fim>=d.total?' disabled':''}>Próxima${I('chevron-right',15)}</button></span></div>`;
}
async function carregaRegs(){
  const q=T.q?'&q='+encodeURIComponent(T.q):'';
  T.data=await api('GET',`/clusters/${T.c}/tabelas/${T.t}/registros?limit=${T.limit}&offset=${T.offset}&ordem=-criado${q}`);
  paintRegs();
}
async function vTabela([c,t],vivo){
  app.innerHTML=shell(skel,'clusters');
  const meta=await apiR('GET',`/clusters/${c}/tabelas/${t}`);
  T={c,t,meta,q:'',offset:0,limit:25,data:{registros:[],total:0,offset:0}};
  const data=await api('GET',`/clusters/${c}/tabelas/${t}/registros?limit=25&ordem=-criado`);if(!vivo())return;
  T.data=data;
  app.innerHTML=shell(`<div class='crumb'><a href='#/'>Clusters</a>${I('chevron-right',14)}<a href='#/c/${esc(c)}'>${esc(c)}</a>${I('chevron-right',14)}<span>${esc(t)}</span></div><header class='head'><div class='row ttl'>${tile(meta.icone,60)}<h1>${esc(meta.nome)}</h1><span class='badge sky' id='cnt'>${meta.registros} registros</span></div><div class='row'><button class='btn' data-act='histTabela'>${I('history',17)}Histórico</button><button class='btn' data-act='exp' data-f='csv'>${I('file-spreadsheet',17)}CSV</button><button class='btn' data-act='exp' data-f='json'>${I('file-json',17)}JSON</button><button class='btn' data-act='campos'>${I('columns-3',17)}Campos</button><button class='btn primary add' data-act='abrirReg'>${I('plus',17)}Registro</button></div></header><div class='toolbar'><span class='inp'>${I('search',17)}<input id='busca' placeholder='Buscar em ${esc(meta.nome)}…' autocomplete='off'></span><button class='btn danger-o sm' data-act='delTabela'>${I('trash-2',15)}Apagar tabela</button></div><div id='regs'></div>`,'clusters');
  paintRegs();
}

/* ---------- status e docs ---------- */
async function vStatus(_,vivo){
  app.innerHTML=shell(head('Status da API','Saúde do Nimbo e do GitHub',null,'activity')+skel,'status');
  const s=await api('GET','/status');if(!vivo())return;
  const g=s.github||{};const pct=g.limite?Math.round(100*g.restantes/g.limite):0;
  app.innerHTML=shell(`${head('Status da API','Saúde do Nimbo e do GitHub',null,'activity')}<div class='kv stg'><section class='card' style='--i:0'><p class='mut'>API</p><div class='big'><span class='dot'></span>Online</div><p class='hint'>Versão ${esc(s.versao)}</p></section><section class='card' style='--i:1'><p class='mut'>Repositório de dados</p><div class='big'><span class='dot${g.ok?'':' off'}'></span>${g.ok?'Conectado':'Com problema'}</div><p class='hint mono'>${esc(g.repo||g.erro||'')}${g.privado===false?' · PÚBLICO, torne privado':''}</p></section><section class='card' style='--i:2'><p class='mut'>Requisições restantes no GitHub</p><div class='big' data-count='${g.restantes||0}'>0</div><div class='bar'><i style='width:${pct}%'></i></div><p class='hint'>${g.reinicia?'Reinicia em '+fmt(g.reinicia):''}</p></section><section class='card' style='--i:3'><p class='mut'>Seu IP</p><div class='big mono' style='font-size:26px'>${esc(s.seuIp||'—')}</div><p class='hint'>Use para autorizar este endereço em um cluster.</p></section></div>`,'status');
  countUp();
}
const ROTAS=[
 ['Clusters',[['GET','/clusters','Lista os clusters','mestra'],['POST','/clusters','Cria cluster (nome, icone, senha, ips, tabelas)','mestra'],['GET','/clusters/:c','Detalhe do cluster e suas tabelas','mestra ou senha+IP'],['PATCH','/clusters/:c','Renomeia ou troca o ícone','mestra'],['DELETE','/clusters/:c','Apaga o cluster e tudo dentro','mestra'],['PATCH','/clusters/:c/senha','Troca a senha','mestra'],['PUT','/clusters/:c/ips','Define os IPs autorizados','mestra'],['PUT','/clusters/:c/permissoes','Define CRUD por tabela','mestra']]],
 ['Tabelas',[['GET','/clusters/:c/tabelas','Lista tabelas','mestra ou senha+IP'],['POST','/clusters/:c/tabelas','Cria tabela (nome, icone, campos)','mestra'],['GET','/clusters/:c/tabelas/:t','Esquema da tabela','R'],['PATCH','/clusters/:c/tabelas/:t','Muda nome, ícone ou campos','mestra'],['DELETE','/clusters/:c/tabelas/:t','Apaga a tabela','mestra']]],
 ['Registros',[['GET','/clusters/:c/tabelas/:t/registros','Lista (?limit ?offset ?ordem ?q)','R'],['POST','/clusters/:c/tabelas/:t/registros','Cria um registro','C'],['POST','/clusters/:c/tabelas/:t/registros/lote','Cria até 500 num commit só','C'],['GET','/clusters/:c/tabelas/:t/registros/:rid','Lê um registro','R'],['PATCH','/clusters/:c/tabelas/:t/registros/:rid','Edita campos','U'],['DELETE','/clusters/:c/tabelas/:t/registros/:rid','Apaga','D']]],
 ['Extras',[['GET','/clusters/:c/tabelas/:t/busca?q=','Filtra registros por texto','R'],['GET','/clusters/:c/tabelas/:t/exportar?formato=json|csv','Baixa tudo','R'],['GET','/clusters/:c/tabelas/:t/historico','Commits como versões','R'],['GET','/status','Saúde da API e limite do GitHub','mestra']]]
];
function vDocs(){
  const bs=String.fromCharCode(92);
  const ex=['<b>x-api-key</b>: chave mestra (NIMBO_API_KEY)','<b>x-cluster-password</b>: senha do cluster (IP precisa estar autorizado)','','curl '+esc(location.origin)+'/api/clusters/meu-negocio/tabelas/clientes/registros '+bs,"  -H 'x-cluster-password: ****'"].join('\n');
  app.innerHTML=shell(`${head('API e rotas','Documentação',null,'book-open')}<div class='stg'><section class='card' style='margin-bottom:24px'><h2>${I('key-round',21)}Autenticação</h2><p class='mut'>Painel e administração usam a chave mestra. Acessos externos usam a senha do cluster, de um IP autorizado, e só fazem o que o CRUD da tabela permite.</p><pre>${ex}</pre></section>${ROTAS.map(([g,rs],k)=>`<section class='card rotas' style='--i:${k+1}'><h3>${g}</h3>${rs.map(([m,p,d,a])=>`<div class='rota'><span class='met ${m}'>${m}</span><span class='mono'>/api${esc(p)}</span><span class='mut'>${esc(d)}</span><span class='badge'>${esc(a)}</span></div>`).join('')}</section>`).join('')}</div><p class='mut'>Versão completa com exemplos no API.md do repositório.</p>`,'docs');
}

/* ---------- roteador ---------- */
const ROTAS_UI=[[/^\/?$/,vClusters],[/^\/login$/,vLogin],[/^\/novo$/,vNovo],[/^\/c\/([a-z0-9-]+)(?:\/(tabelas|senha|ips|crud|conectar))?$/,vCluster],[/^\/c\/([a-z0-9-]+)\/t\/([a-z0-9-]+)$/,vTabela],[/^\/status$/,vStatus],[/^\/docs$/,vDocs]];
let seq=0;
async function render(){
  const my=++seq;const h=location.hash.replace(/^#/,'')||'/';
  closeModal();
  if(!store.get(KEY)&&h!=='/login'){location.hash='#/login';return}
  for(const [re,fn] of ROTAS_UI){
    const m=h.match(re);if(!m)continue;
    try{await fn(m.slice(1),()=>my===seq)}catch(e){
      if(my!==seq)return;
      if(e.status===401){store.del(KEY);location.hash='#/login';return}
      app.innerHTML=shell(vazio('circle-alert','Algo deu errado',e.message,`<button class='btn' data-act='recarregar'>${I('rotate-ccw',17)}Tentar de novo</button>`));
    }
    return;
  }
  app.innerHTML=shell(vazio('compass','Página não encontrada','Esse endereço não existe no painel.',`<a class='btn' href='#/'>Voltar ao início</a>`));
}
addEventListener('hashchange',render);
render();

/* ---------- ações ---------- */
function modalTabela(){
  IT={icone:'1f4e6'};
  modal(`<h3>Nova tabela</h3><form id='fTabela' autocomplete='off'><label>Nome<input name='nome' required maxlength='48' placeholder='clientes'></label><div class='pick'>${picker(IT.icone)}</div><label>Campos<input name='campos' class='mono' placeholder='nome, email, idade:numero, ativo:booleano'></label><p class='hint'>Tipos: texto (padrão), numero, booleano, data.</p><div class='row end'><button type='button' class='btn' data-act='fechar'>Cancelar</button><button class='btn primary'>${I('plus',17)}Criar tabela</button></div></form>`);
}
function modalReg(id){
  const rec=id?T.data.registros.find(r=>r.id===id)||{}:{};
  const campos=T.meta.campos||[];
  const form=campos.length?campos.map((c,i)=>fieldInput(c,i,rec[c.nome])).join(''):`<label>Registro (JSON)<textarea name='json' class='mono'>${esc(id?JSON.stringify(Object.fromEntries(Object.entries(rec).filter(([k])=>!['id','criado','atualizado'].includes(k))),null,2):'{}')}</textarea></label>`;
  modal(`<h3>${id?'Editar registro':'Novo registro'}</h3><form id='fReg' data-id='${esc(id||'')}' autocomplete='off'>${form}<div class='row end'><button type='button' class='btn' data-act='fechar'>Cancelar</button><button class='btn primary'>${I('check',17)}Salvar</button></div></form>`,true);
}
const actions={
  sair(){store.del(KEY);location.hash='#/login'},
  recarregar(){render()},
  fechar(){closeModal()},
  olho(el){const i=el.closest('.inp').querySelector('input');const show=i.type==='password';i.type=show?'text':'password';el.innerHTML=I(show?'eye-off':'eye',17)},
  pickIcon(el){IT.icone=el.dataset.c;el.closest('.pick').innerHTML=picker(IT.icone);if($('#prev'))$('#prev').innerHTML=wzPrev()},
  addIp(){const i=$('#ipIn');const v=i.value.trim();if(!v)return;if(!validIp(v))return toast('IP inválido','erro');const a=ipState();if(!a.includes(v))a.push(v);i.value='';paintIps();if($('#prev'))$('#prev').innerHTML=wzPrev()},
  rmIp(el){ipState().splice(+el.dataset.i,1);paintIps();if($('#prev'))$('#prev').innerHTML=wzPrev()},
  async meuIp(){try{const s=await api('GET','/status');const a=ipState();if(s.seuIp&&!a.includes(s.seuIp))a.push(s.seuIp);paintIps();if($('#prev'))$('#prev').innerHTML=wzPrev()}catch(e){toast(e.message,'erro')}},
  addTb(){const i=$('#tbIn');const v=i.value.trim();if(!v)return;if(!slug(v))return toast('Nome inválido','erro');if(!N.tabelas.some(t=>slug(t)===slug(v)))N.tabelas.push(v);i.value='';paintTbs();$('#prev').innerHTML=wzPrev()},
  rmTb(el){N.tabelas.splice(+el.dataset.i,1);paintTbs();$('#prev').innerHTML=wzPrev()},
  wzNext(){
    if(N.step===0&&!slug(N.nome)){toast('Informe um nome para o cluster','erro');const i=$('input[name=nome]');if(i){i.classList.remove('shake');void i.offsetWidth;i.classList.add('shake');i.focus()}return}
    if(N.step===1&&N.senha.length<8){toast('A senha precisa ter ao menos 8 caracteres','erro');const i=$('input[name=senha]');if(i){i.classList.remove('shake');void i.offsetWidth;i.classList.add('shake');i.focus()}return}
    N.step++;wzDraw();
  },
  wzBack(){N.step--;wzDraw(true)},
  async wzCriar(el){
    try{
      await busy(el,()=>api('POST','/clusters',{nome:N.nome.trim(),icone:N.icone,senha:N.senha,ips:N.ips,tabelas:N.tabelas}));
      sucesso(slug(N.nome));
    }catch(e){toast(e.message,'erro')}
  },
  novaTabela(){modalTabela()},
  async salvarIps(el){try{await busy(el,()=>api('PUT',`/clusters/${S.cl.id}/ips`,{ips:S.ips}));toast('IPs salvos')}catch(e){toast(e.message,'erro')}},
  async salvarCrud(el){
    const p={};document.querySelectorAll('.cb[data-t]').forEach(c=>{const t=c.dataset.t;p[t]=p[t]||{};p[t][c.dataset.op]=c.checked});
    try{await busy(el,()=>api('PUT',`/clusters/${S.cl.id}/permissoes`,{permissoes:p}));toast('Permissões salvas')}catch(e){toast(e.message,'erro')}
  },
  copiar(el){navigator.clipboard.writeText(S.cmd).then(()=>{el.innerHTML=I('check',15)+'Copiado';setTimeout(()=>{el.innerHTML=I('copy',15)+'Copiar'},1600)}).catch(()=>toast('Não foi possível copiar','erro'))},
  delCluster(){modal(`<h3>Apagar cluster</h3><p class='mut'>Isso remove todas as tabelas e registros de <b>${esc(S.cl.id)}</b> do GitHub (o histórico de commits continua). Digite o nome para confirmar.</p><form id='fDelCluster'><label><input name='n' class='mono' placeholder='${esc(S.cl.id)}' autocomplete='off'></label><div class='row end'><button type='button' class='btn' data-act='fechar'>Cancelar</button><button class='btn danger'>${I('trash-2',17)}Apagar cluster</button></div></form>`)},
  abrirReg(el){modalReg(el.dataset.id)},
  async delReg(el){if(!await confirmar('Apagar registro','Esta ação gera um commit e não pode ser desfeita pelo painel.','Apagar',true))return;try{await api('DELETE',`/clusters/${T.c}/tabelas/${T.t}/registros/${el.dataset.id}`);toast('Registro apagado');await carregaRegs()}catch(e){toast(e.message,'erro')}},
  async delTabela(){if(!await confirmar('Apagar tabela',`Remove a tabela ${T.t} e todos os registros.`,'Apagar tabela',true))return;try{await api('DELETE',`/clusters/${T.c}/tabelas/${T.t}`);toast('Tabela apagada');location.hash='#/c/'+T.c}catch(e){toast(e.message,'erro')}},
  campos(){modal(`<h3>Campos da tabela</h3><form id='fCampos'><label>Campos (separados por vírgula)<input name='campos' class='mono' value='${esc((T.meta.campos||[]).map(c=>c.nome+':'+c.tipo).join(', '))}' placeholder='nome, email, idade:numero'></label><p class='hint'>Tipos: texto, numero, booleano, data. Registros já salvos não são alterados.</p><div class='row end'><button type='button' class='btn' data-act='fechar'>Cancelar</button><button class='btn primary'>${I('check',17)}Salvar</button></div></form>`)},
  async histTabela(){
    const o=modal(`<h3>Histórico</h3><p class='mut'>Commits que alteraram esta tabela.</p><div class='hist'><p class='hint'>Carregando…</p></div>`,true);
    try{const {commits}=await api('GET',`/clusters/${T.c}/tabelas/${T.t}/historico`);o.querySelector('.hist').innerHTML=commits.length?commits.map((c,k)=>`<a style='--i:${k}' href='${esc(c.url)}' target='_blank' rel='noopener'><b>${esc(c.mensagem)}</b><span class='mut mono' style='font-size:12.5px'>${esc(c.sha)} · ${esc(c.autor||'')} · ${fmt(c.data)}</span></a>`).join(''):"<p class='hint'>Sem commits ainda.</p>"}catch(e){o.querySelector('.hist').innerHTML=`<p class='err'>${esc(e.message)}</p>`}
  },
  async exp(el){
    const f=el.dataset.f;
    const r=await fetch(`/api/clusters/${T.c}/tabelas/${T.t}/exportar?formato=${f}`,{headers:{'x-api-key':store.get(KEY)}});
    if(!r.ok)return toast('Falha ao exportar','erro');
    const b=await r.blob();const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`${T.t}.${f}`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);toast('Arquivo baixado');
  },
  async pag(el){T.offset=Math.max(0,T.offset+(+el.dataset.d)*T.limit);try{await carregaRegs()}catch(e){toast(e.message,'erro')}}
};
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(el&&actions[el.dataset.act]){e.preventDefault();actions[el.dataset.act](el,e)}});

document.addEventListener('input',e=>{
  const t=e.target;
  if($('#wzBody')){
    if(t.name==='nome'){N.nome=t.value;const s=$('#slugPrev');if(s)s.textContent=slug(t.value)||'meu-negocio';$('#prev').innerHTML=wzPrev()}
    if(t.name==='senha'){
      N.senha=t.value;const m=meter(t.value);
      document.querySelectorAll('#meter i').forEach((b,i)=>b.classList.toggle('on',i<m));
      $('#meterTxt').textContent=!t.value?'Mínimo de 8 caracteres':['Fraca','Razoável','Boa','Forte','Forte'][m]+' · guardada só como hash';
    }
  }
  if(t.id==='busca'){clearTimeout(tm);tm=setTimeout(async()=>{T.q=t.value.trim();T.offset=0;try{await carregaRegs()}catch(err){toast(err.message,'erro')}},300)}
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&$('#wzBody')&&e.target.matches('input')){e.preventDefault();if(e.target.id==='ipIn')actions.addIp();else if(e.target.id==='tbIn')actions.addTb();else if(N.step<2)actions.wzNext()}});

document.addEventListener('submit',async e=>{
  const f=e.target;e.preventDefault();
  const btn=f.querySelector('button:not([type=button])');if(btn)btn.classList.add('loading');
  try{
    if(f.id==='fLogin'){
      const k=f.elements.chave.value.trim();store.set(KEY,k);
      try{await api('GET','/status');location.hash='#/'}catch(err){store.del(KEY);$('#loginErr').textContent=err.message;const c=$('#fLogin');c.classList.remove('shake');void c.offsetWidth;c.classList.add('shake')}
    }else if(f.id==='fSenha'){
      if(f.elements.s1.value!==f.elements.s2.value)throw new Error('As senhas não conferem.');
      await api('PATCH',`/clusters/${S.cl.id}/senha`,{senha:f.elements.s1.value});toast('Senha trocada');f.reset();
    }else if(f.id==='fTabela'){
      const campos=f.elements.campos.value.split(',').map(s=>s.trim()).filter(Boolean);
      const t=await api('POST',`/clusters/${S.cl.id}/tabelas`,{nome:f.elements.nome.value.trim(),icone:IT.icone,campos});
      closeModal();toast('Tabela criada');location.hash=`#/c/${S.cl.id}/t/${t.id}`;
    }else if(f.id==='fDelCluster'){
      if(f.elements.n.value.trim()!==S.cl.id)throw new Error('O nome não confere.');
      await api('DELETE','/clusters/'+S.cl.id);closeModal();toast('Cluster apagado');location.hash='#/';
    }else if(f.id==='fCampos'){
      const campos=f.elements.campos.value.split(',').map(s=>s.trim()).filter(Boolean);
      T.meta=Object.assign(T.meta,await api('PATCH',`/clusters/${T.c}/tabelas/${T.t}`,{campos}));
      closeModal();toast('Campos salvos');await vTabela([T.c,T.t],()=>true);
    }else if(f.id==='fReg'){
      const id=f.dataset.id;let data={};
      const campos=T.meta.campos||[];
      if(campos.length){campos.forEach((c,i)=>{const el=f.elements['c_'+i];if(c.tipo==='booleano')data[c.nome]=el.checked;else if(c.tipo==='numero')data[c.nome]=el.value===''?null:Number(el.value);else if(el.value!==''||id)data[c.nome]=el.value})}
      else{try{data=JSON.parse(f.elements.json.value||'{}')}catch(err){throw new Error('JSON inválido.')}}
      if(id)await api('PATCH',`/clusters/${T.c}/tabelas/${T.t}/registros/${id}`,data);
      else await api('POST',`/clusters/${T.c}/tabelas/${T.t}/registros`,data);
      closeModal();toast(id?'Registro atualizado':'Registro criado');
      T.meta=await api('GET',`/clusters/${T.c}/tabelas/${T.t}`);await carregaRegs();
      const b=$('#cnt');if(b)b.textContent=T.meta.registros+' registros';
    }
  }catch(err){toast(err.message,'erro');if(err.status===401&&f.id!=='fLogin'){store.del(KEY);location.hash='#/login'}}
  if(btn)btn.classList.remove('loading');
});
