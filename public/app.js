'use strict';
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\u0022/g,'&quot;').replace(/\u0027/g,'&#39;');
const slug=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,48);
const store={get(k){try{return localStorage.getItem(k)||''}catch(e){return ''}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const KEY='nimbo.chave';
const app=$('#app');
const fmt=d=>d?new Date(d).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'';
const ICONES=[['1f680','Foguete'],['1f4e6','Caixa'],['1f4b0','Dinheiro'],['1f4da','Livros'],['1f4a1','Ideia'],['1f3cb','Treino'],['1f6d2','Compras'],['1f355','Comida'],['1f3ae','Jogos'],['1f3a7','Musica'],['1f4c5','Agenda'],['1f511','Chaves'],['1f33f','Plantas'],['1f9ea','Testes'],['1f465','Pessoas'],['2b50','Favoritos']];
const ico=(c,s=28)=>`<img class='ico' width='${s}' height='${s}' src='https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/svg/${esc(c)}.svg' alt='' loading='lazy'>`;
const tile=(c,s=48)=>`<span class='tile' style='--s:${s}px'>${ico(c,Math.round(s*.55))}</span>`;
const picker=sel=>ICONES.map(([c,n])=>`<button type='button' class='pk${c===sel?' on':''}' data-act='pickIcon' data-c='${c}' title='${n}'>${ico(c,26)}</button>`).join('');
const head=(t,sub,acoes)=>`<header class='head'><div><p class='eyebrow'>${esc(sub||'')}</p><h1>${esc(t)}</h1></div><div class='row'>${acoes||''}</div></header>`;
const validIp=v=>/^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/.test(v)||(/^[0-9a-fA-F:]+$/.test(v)&&v.includes(':'));
let N={},S={},T={},IT={},tm;

async function api(method,path,body){
  const r=await fetch('/api'+path,{method,headers:{'content-type':'application/json','x-api-key':store.get(KEY)},body:body===undefined?undefined:JSON.stringify(body)});
  const t=await r.text();let d={};try{d=t?JSON.parse(t):{}}catch(e){}
  if(!r.ok){const e=new Error(d.mensagem||('Erro '+r.status));e.status=r.status;throw e}
  return d;
}
function toast(msg,tipo='ok'){const el=document.createElement('div');el.className='toast '+tipo;el.textContent=msg;$('#toasts').appendChild(el);setTimeout(()=>el.remove(),3800)}
function modal(html,wide){closeModal();const o=document.createElement('div');o.className='overlay';o.innerHTML=`<div class='modal${wide?' wide':''}' role='dialog' aria-modal='true'>${html}</div>`;document.body.appendChild(o);o.addEventListener('mousedown',e=>{if(e.target===o)closeModal()});const f=o.querySelector('input:not([type=checkbox]),select,textarea');if(f)f.focus();return o}
function closeModal(){const o=document.querySelector('.overlay');if(o)o.remove()}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
function confirmar(titulo,texto,rotulo,perigo){return new Promise(res=>{const o=modal(`<h3>${esc(titulo)}</h3><p class='mut'>${esc(texto)}</p><div class='row end'><button class='btn' data-x='n'>Cancelar</button><button class='btn ${perigo?'danger':'primary'}' data-x='s'>${esc(rotulo||'Confirmar')}</button></div>`);o.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b)return;closeModal();res(b.dataset.x==='s')})})}

function shell(inner,ativo){
  const nav=[['/','Clusters','clusters'],['/docs','API e rotas','docs'],['/status','Status','status']];
  return `<div class='shell'><aside class='side'><a class='brand' href='#/'><img src='/logo.svg' alt='' width='40' height='34'><span>nimbo</span></a><nav>${nav.map(([h,n,k])=>`<a class='nav${ativo===k?' on':''}' href='#${h}'><i></i>${n}</a>`).join('')}</nav><div class='grow'></div><button class='nav' data-act='sair'><i></i>Sair</button></aside><main class='main'>${inner}</main></div>`;
}
const skel=`<div class='grid'>${"<div class='card sk-card'></div>".repeat(3)}</div>`;

/* ---------- login ---------- */
function vLogin(){
  app.innerHTML=`<div class='login'><form class='card' id='fLogin'><a class='brand' href='#/'><img src='/logo.svg' alt='' width='48' height='40'><span>nimbo</span></a><p class='mut'>Entre com a chave mestra (NIMBO_API_KEY da Vercel).</p><label>Chave mestra<input name='chave' type='password' class='mono' autocomplete='current-password' required></label><p class='err' id='loginErr'></p><button class='btn primary'>Entrar</button></form></div>`;
  const i=$('#fLogin input');if(i)i.focus();
}

/* ---------- clusters ---------- */
async function vClusters(_,vivo){
  const topo=head('Clusters','Seus dados, guardados no GitHub',"<a class='btn primary' href='#/novo'>+ Novo cluster</a>");
  app.innerHTML=shell(topo+skel,'clusters');
  const {clusters}=await api('GET','/clusters');if(!vivo())return;
  const corpo=clusters.length?`<div class='grid'>${clusters.map(c=>`<a class='card cl' href='#/c/${esc(c.id)}'>${tile(c.icone,56)}<div><h3>${esc(c.nome)}</h3><p class='mut'>${c.tabelas} ${c.tabelas===1?'tabela':'tabelas'} · ${c.ips.length} ${c.ips.length===1?'IP autorizado':'IPs autorizados'}</p></div><span class='chip mono'>${esc(c.id)}</span></a>`).join('')}</div>`:`<div class='vazio'><h2>Nenhum cluster ainda</h2><p class='mut'>Um cluster é uma pasta no GitHub com suas tabelas, senha e regras de acesso.</p><a class='btn primary' href='#/novo'>Criar o primeiro cluster</a></div>`;
  app.innerHTML=shell(topo+corpo,'clusters');
}

function vNovo(){
  N={icone:'1f4e6',ips:[],tabelas:[]};IT=N;
  app.innerHTML=shell(`${head('Criar cluster','Clusters / Novo')}<form id='fNovo' class='cols' autocomplete='off'><div class='col'><section class='card'><h2>Identidade</h2><p class='mut'>Nome e ícone do cluster</p><label>Nome do cluster<input name='nome' required maxlength='48' placeholder='meu-negocio' class='mono'></label><p class='hint'>Vira a pasta: clusters/<b id='slugPrev'>meu-negocio</b></p><div class='pick'>${picker(N.icone)}</div></section><section class='card'><h2>Senha de acesso</h2><p class='mut'>Pedida nas chamadas externas deste cluster. Guardada só como hash.</p><label>Senha<input name='senha' type='password' required minlength='8' class='mono' autocomplete='new-password'></label><div class='meter' id='meter'><i></i><i></i><i></i><i></i><span class='hint' id='meterTxt'>Mínimo de 8 caracteres</span></div></section></div><div class='col'><section class='card'><h2>IPs autorizados</h2><p class='mut'>Só esses endereços acessam o cluster por fora do painel.</p><div class='row' style='margin-top:16px;flex-wrap:nowrap'><input id='ipIn' class='mono' placeholder='189.40.12.77 ou 203.0.113.0/24'><button type='button' class='btn' data-act='addIp'>Adicionar</button></div><button type='button' class='btn-link' data-act='meuIp'>+ Usar meu IP atual</button><div id='ipList' class='list'></div></section><section class='card'><h2>Tabelas iniciais</h2><p class='mut'>Opcional. Dá para criar depois.</p><div class='row' style='margin-top:16px;flex-wrap:nowrap'><input id='tbIn' placeholder='clientes'><button type='button' class='btn' data-act='addTb'>Adicionar</button></div><div id='tbList' class='chips'></div></section></div></form><div class='row end'><a class='btn' href='#/'>Cancelar</a><button class='btn primary' form='fNovo'>Criar cluster</button></div>`,'clusters');
  paintIps();paintTbs();
}
const ipState=()=>$('#fNovo')?N.ips:S.ips;
function paintIps(){const l=$('#ipList');if(!l)return;const a=ipState();l.innerHTML=a.length?a.map((ip,i)=>`<div class='item'><span class='mono'>${esc(ip)}</span><button type='button' class='btn-link rd' data-act='rmIp' data-i='${i}'>Remover</button></div>`).join(''):"<p class='hint'>Nenhum IP. Sem IPs, só a chave mestra acessa o cluster.</p>"}
function paintTbs(){const l=$('#tbList');if(!l)return;l.innerHTML=N.tabelas.map((t,i)=>`<span class='chip mono'>${esc(t)}<button type='button' data-act='rmTb' data-i='${i}' aria-label='remover'>×</button></span>`).join('')}

/* ---------- cluster ---------- */
async function vCluster([id,aba],vivo){
  aba=aba||'tabelas';
  app.innerHTML=shell(skel,'clusters');
  const cl=await api('GET','/clusters/'+id);if(!vivo())return;
  S.cl=cl;S.ips=[...(cl.ips||[])];
  const n=cl.tabelas.length;
  const tabs=[['tabelas','Tabelas'],['senha','Senha'],['ips','IPs autorizados'],['crud','Permissões CRUD']];
  const corpo=aba==='tabelas'?tabTabelas(cl):aba==='senha'?tabSenha():aba==='ips'?tabIps():tabCrud(cl);
  app.innerHTML=shell(`<div class='crumb'><a href='#/'>Clusters</a> / ${esc(id)}</div><header class='head'><div class='row ttl'>${tile(cl.icone,56)}<h1>${esc(cl.nome)}</h1><span class='badge sky'>${n} ${n===1?'tabela':'tabelas'}</span></div><div class='row'><button class='btn danger-o' data-act='delCluster'>Apagar</button><button class='btn primary' data-act='novaTabela'>+ Nova tabela</button></div></header><div class='tabs'>${tabs.map(([k,t])=>`<a class='${aba===k?'on':''}' href='#/c/${esc(id)}/${k}'>${t}</a>`).join('')}</div>${corpo}`,'clusters');
  if(aba==='ips')paintIps();
}
const vazioTb=()=>`<div class='vazio'><h2>Nenhuma tabela</h2><p class='mut'>Crie a primeira tabela deste cluster.</p><button class='btn primary' data-act='novaTabela'>+ Nova tabela</button></div>`;
function tabTabelas(cl){
  if(!cl.tabelas.length)return vazioTb();
  return cl.tabelas.map(t=>`<a class='row-card' href='#/c/${esc(cl.id)}/t/${esc(t.id)}'>${tile(t.icone,44)}<div><b>${esc(t.nome)}</b><span class='mut mono'>${esc((t.campos||[]).map(c=>c.nome).join(' · ')||'sem campos definidos')}</span></div><span class='badge'>${t.registros} registros</span></a>`).join('');
}
function tabSenha(){
  return `<section class='card' style='max-width:520px'><h2>Senha do cluster</h2><p class='mut'>Enviada no header x-cluster-password. Trocar invalida a senha antiga.</p><form id='fSenha' autocomplete='off'><label>Nova senha<input name='s1' type='password' class='mono' minlength='8' required autocomplete='new-password'></label><label>Repita a nova senha<input name='s2' type='password' class='mono' minlength='8' required autocomplete='new-password'></label><div class='row end'><button class='btn primary'>Trocar senha</button></div></form></section>`;
}
function tabIps(){
  return `<section class='card' style='max-width:620px'><h2>IPs autorizados</h2><p class='mut'>Aceita IPv4, faixas CIDR (203.0.113.0/24) e IPv6. Lista vazia bloqueia todo acesso externo.</p><div class='row' style='margin-top:16px;flex-wrap:nowrap'><input id='ipIn' class='mono' placeholder='189.40.12.77'><button type='button' class='btn' data-act='addIp'>Adicionar</button></div><button type='button' class='btn-link' data-act='meuIp'>+ Usar meu IP atual</button><div id='ipList' class='list'></div><div class='row end'><button class='btn primary' data-act='salvarIps'>Salvar IPs</button></div></section>`;
}
function tabCrud(cl){
  if(!cl.tabelas.length)return vazioTb();
  const linhas=cl.tabelas.map(t=>{const p=cl.permissoes[t.id]||{};return `<tr><td class='mono'>${esc(t.id)}</td>${['c','r','u','d'].map(o=>`<td><input type='checkbox' class='cb' data-t='${esc(t.id)}' data-op='${o}'${p[o]?' checked':''}></td>`).join('')}</tr>`}).join('');
  return `<section class='card'><h2>Tabelas e permissões</h2><p class='mut'>C criar · R ler · U atualizar · D apagar. Vale para acessos externos (senha + IP). O painel usa a chave mestra, que tem acesso total.</p><div class='tbl-wrap'><table class='tbl'><thead><tr><th>Tabela</th><th>C</th><th>R</th><th>U</th><th>D</th></tr></thead><tbody>${linhas}</tbody></table></div><div class='row end'><button class='btn primary' data-act='salvarCrud'>Salvar permissões</button></div></section>`;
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
  if(!d.registros.length){box.innerHTML=`<div class='vazio' style='margin-top:20px'><h2>${T.q?'Nada encontrado':'Sem registros'}</h2><p class='mut'>${T.q?'Tente outro termo de busca.':(cols.length?'Adicione o primeiro registro.':'Defina os campos da tabela e adicione o primeiro registro.')}</p>${T.q?'':`<button class='btn primary' data-act='abrirReg'>+ Registro</button>`}</div>`;return}
  const ini=d.offset+1,fim=d.offset+d.registros.length;
  box.innerHTML=`<div class='tbl-wrap'><table class='tbl'><thead><tr>${cols.map(c=>`<th>${esc(c)}</th>`).join('')}<th>Criado</th><th></th></tr></thead><tbody>${d.registros.map(r=>`<tr>${cols.map(c=>`<td>${cel(r[c])}</td>`).join('')}<td class='mut'>${fmt(r.criado)}</td><td class='act'><button class='btn sm' data-act='abrirReg' data-id='${esc(r.id)}'>Editar</button> <button class='btn sm danger-o' data-act='delReg' data-id='${esc(r.id)}'>Apagar</button></td></tr>`).join('')}</tbody></table></div><div class='pag'><span>Mostrando ${ini}–${fim} de ${d.total}. Cada alteração vira um commit.</span><span class='row'><button class='btn sm' data-act='pag' data-d='-1'${d.offset===0?' disabled':''}>‹ Anterior</button><button class='btn sm' data-act='pag' data-d='1'${fim>=d.total?' disabled':''}>Próxima ›</button></span></div>`;
}
async function carregaRegs(){
  const q=T.q?'&q='+encodeURIComponent(T.q):'';
  T.data=await api('GET',`/clusters/${T.c}/tabelas/${T.t}/registros?limit=${T.limit}&offset=${T.offset}&ordem=-criado${q}`);
  paintRegs();
}
async function vTabela([c,t],vivo){
  app.innerHTML=shell(skel,'clusters');
  const meta=await api('GET',`/clusters/${c}/tabelas/${t}`);
  T={c,t,meta,q:'',offset:0,limit:25,data:{registros:[],total:0,offset:0}};
  const data=await api('GET',`/clusters/${c}/tabelas/${t}/registros?limit=25&ordem=-criado`);if(!vivo())return;
  T.data=data;
  app.innerHTML=shell(`<div class='crumb'><a href='#/'>Clusters</a> / <a href='#/c/${esc(c)}'>${esc(c)}</a> / ${esc(t)}</div><header class='head'><div class='row ttl'>${tile(meta.icone,56)}<h1>${esc(meta.nome)}</h1><span class='badge sky'>${meta.registros} registros</span></div><div class='row'><button class='btn' data-act='histTabela'>Histórico</button><button class='btn' data-act='exp' data-f='csv'>CSV</button><button class='btn' data-act='exp' data-f='json'>JSON</button><button class='btn' data-act='campos'>Campos</button><button class='btn primary' data-act='abrirReg'>+ Registro</button></div></header><div class='toolbar'><input id='busca' placeholder='Buscar em ${esc(meta.nome)}…' autocomplete='off'><button class='btn danger-o sm' data-act='delTabela'>Apagar tabela</button></div><div id='regs'></div>`,'clusters');
  paintRegs();
}

/* ---------- status e docs ---------- */
async function vStatus(_,vivo){
  app.innerHTML=shell(head('Status da API','Saúde do Nimbo e do GitHub')+skel,'status');
  const s=await api('GET','/status');if(!vivo())return;
  const g=s.github||{};const pct=g.limite?Math.round(100*g.restantes/g.limite):0;
  app.innerHTML=shell(`${head('Status da API','Saúde do Nimbo e do GitHub')}<div class='kv'><section class='card'><p class='mut'>API</p><div class='big'>Online</div><p class='hint'>Versão ${esc(s.versao)}</p></section><section class='card'><p class='mut'>Repositório de dados</p><div class='big'>${g.ok?'Conectado':'Com problema'}</div><p class='hint mono'>${esc(g.repo||g.erro||'')}${g.privado===false?' · PÚBLICO, torne privado':''}</p></section><section class='card'><p class='mut'>Requisições restantes no GitHub</p><div class='big'>${g.restantes!=null?g.restantes.toLocaleString('pt-BR'):'—'}</div><div class='bar'><i style='width:${pct}%'></i></div><p class='hint'>${g.reinicia?'Reinicia em '+fmt(g.reinicia):''}</p></section><section class='card'><p class='mut'>Seu IP</p><div class='big mono' style='font-size:26px'>${esc(s.seuIp||'—')}</div><p class='hint'>Use para autorizar este endereço em um cluster.</p></section></div>`,'status');
}
const ROTAS=[
 ['Clusters',[['GET','/clusters','Lista os clusters','mestra'],['POST','/clusters','Cria cluster (nome, icone, senha, ips, tabelas)','mestra'],['GET','/clusters/:c','Detalhe do cluster e suas tabelas','mestra ou senha+IP'],['PATCH','/clusters/:c','Renomeia ou troca o ícone','mestra'],['DELETE','/clusters/:c','Apaga o cluster e tudo dentro','mestra'],['PATCH','/clusters/:c/senha','Troca a senha','mestra'],['PUT','/clusters/:c/ips','Define os IPs autorizados','mestra'],['PUT','/clusters/:c/permissoes','Define CRUD por tabela','mestra']]],
 ['Tabelas',[['GET','/clusters/:c/tabelas','Lista tabelas','mestra ou senha+IP'],['POST','/clusters/:c/tabelas','Cria tabela (nome, icone, campos)','mestra'],['GET','/clusters/:c/tabelas/:t','Esquema da tabela','R'],['PATCH','/clusters/:c/tabelas/:t','Muda nome, ícone ou campos','mestra'],['DELETE','/clusters/:c/tabelas/:t','Apaga a tabela','mestra']]],
 ['Registros',[['GET','/clusters/:c/tabelas/:t/registros','Lista (?limit ?offset ?ordem ?q)','R'],['POST','/clusters/:c/tabelas/:t/registros','Cria um registro','C'],['POST','/clusters/:c/tabelas/:t/registros/lote','Cria até 500 num commit só','C'],['GET','/clusters/:c/tabelas/:t/registros/:rid','Lê um registro','R'],['PATCH','/clusters/:c/tabelas/:t/registros/:rid','Edita campos','U'],['DELETE','/clusters/:c/tabelas/:t/registros/:rid','Apaga','D']]],
 ['Extras',[['GET','/clusters/:c/tabelas/:t/busca?q=','Filtra registros por texto','R'],['GET','/clusters/:c/tabelas/:t/exportar?formato=json|csv','Baixa tudo','R'],['GET','/clusters/:c/tabelas/:t/historico','Commits como versões','R'],['GET','/status','Saúde da API e limite do GitHub','mestra']]]
];
function vDocs(){
  app.innerHTML=shell(`${head('API e rotas','Documentação')}<section class='card' style='margin-bottom:24px'><h2>Autenticação</h2><p class='mut'>Painel e administração usam a chave mestra. Acessos externos usam a senha do cluster, de um IP autorizado, e só fazem o que o CRUD da tabela permite.</p><pre><b>x-api-key</b>: chave mestra (NIMBO_API_KEY)\n<b>x-cluster-password</b>: senha do cluster (IP precisa estar autorizado)\n\ncurl https://SEU-DOMINIO/api/clusters/meu-negocio/tabelas/clientes/registros \\\n  -H 'x-cluster-password: ****'</pre></section>${ROTAS.map(([g,rs])=>`<section class='card rotas'><h3>${g}</h3>${rs.map(([m,p,d,a])=>`<div class='rota'><span class='met ${m}'>${m}</span><span class='mono'>/api${esc(p)}</span><span class='mut'>${esc(d)}</span><span class='badge'>${esc(a)}</span></div>`).join('')}</section>`).join('')}<p class='mut'>Versão completa com exemplos no API.md do repositório.</p>`,'docs');
}

/* ---------- roteador ---------- */
const ROTAS_UI=[[/^\/?$/,vClusters],[/^\/login$/,vLogin],[/^\/novo$/,vNovo],[/^\/c\/([a-z0-9-]+)(?:\/(tabelas|senha|ips|crud))?$/,vCluster],[/^\/c\/([a-z0-9-]+)\/t\/([a-z0-9-]+)$/,vTabela],[/^\/status$/,vStatus],[/^\/docs$/,vDocs]];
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
      app.innerHTML=shell(`<div class='vazio'><h2>Algo deu errado</h2><p class='mut'>${esc(e.message)}</p><button class='btn' data-act='recarregar'>Tentar de novo</button></div>`);
    }
    return;
  }
  app.innerHTML=shell("<div class='vazio'><h2>Página não encontrada</h2><a class='btn' href='#/'>Voltar</a></div>");
}
addEventListener('hashchange',render);
render();

/* ---------- ações ---------- */
function modalTabela(){
  IT={icone:'1f4e6'};
  modal(`<h3>Nova tabela</h3><form id='fTabela' autocomplete='off'><label>Nome<input name='nome' required maxlength='48' placeholder='clientes'></label><div class='pick'>${picker(IT.icone)}</div><label>Campos<input name='campos' class='mono' placeholder='nome, email, idade:numero, ativo:booleano'></label><p class='hint'>Tipos: texto (padrão), numero, booleano, data.</p><div class='row end'><button type='button' class='btn' data-act='fechar'>Cancelar</button><button class='btn primary'>Criar tabela</button></div></form>`);
}
function modalReg(id){
  const rec=id?T.data.registros.find(r=>r.id===id)||{}:{};
  const campos=T.meta.campos||[];
  const form=campos.length?campos.map((c,i)=>fieldInput(c,i,rec[c.nome])).join(''):`<label>Registro (JSON)<textarea name='json' class='mono'>${esc(id?JSON.stringify(Object.fromEntries(Object.entries(rec).filter(([k])=>!['id','criado','atualizado'].includes(k))),null,2):'{}')}</textarea></label>`;
  modal(`<h3>${id?'Editar registro':'Novo registro'}</h3><form id='fReg' data-id='${esc(id||'')}' autocomplete='off'>${form}<div class='row end'><button type='button' class='btn' data-act='fechar'>Cancelar</button><button class='btn primary'>Salvar</button></div></form>`,true);
}
const actions={
  sair(){store.del(KEY);location.hash='#/login'},
  recarregar(){render()},
  fechar(){closeModal()},
  pickIcon(el){IT.icone=el.dataset.c;el.closest('.pick').innerHTML=picker(IT.icone)},
  addIp(){const i=$('#ipIn');const v=i.value.trim();if(!v)return;if(!validIp(v))return toast('IP inválido','erro');const a=ipState();if(!a.includes(v))a.push(v);i.value='';paintIps()},
  rmIp(el){ipState().splice(+el.dataset.i,1);paintIps()},
  async meuIp(){try{const s=await api('GET','/status');const a=ipState();if(s.seuIp&&!a.includes(s.seuIp))a.push(s.seuIp);paintIps()}catch(e){toast(e.message,'erro')}},
  addTb(){const i=$('#tbIn');const v=i.value.trim();if(!v)return;if(!slug(v))return toast('Nome inválido','erro');if(!N.tabelas.some(t=>slug(t)===slug(v)))N.tabelas.push(v);i.value='';paintTbs()},
  rmTb(el){N.tabelas.splice(+el.dataset.i,1);paintTbs()},
  novaTabela(){modalTabela()},
  async salvarIps(el){el.disabled=true;try{await api('PUT',`/clusters/${S.cl.id}/ips`,{ips:S.ips});toast('IPs salvos')}catch(e){toast(e.message,'erro')}el.disabled=false},
  async salvarCrud(el){
    const p={};document.querySelectorAll('.cb[data-t]').forEach(c=>{const t=c.dataset.t;p[t]=p[t]||{};p[t][c.dataset.op]=c.checked});
    el.disabled=true;try{await api('PUT',`/clusters/${S.cl.id}/permissoes`,{permissoes:p});toast('Permissões salvas')}catch(e){toast(e.message,'erro')}el.disabled=false;
  },
  delCluster(){modal(`<h3>Apagar cluster</h3><p class='mut'>Isso remove todas as tabelas e registros de <b>${esc(S.cl.id)}</b> do GitHub (o histórico de commits continua). Digite o nome para confirmar.</p><form id='fDelCluster'><label><input name='n' class='mono' placeholder='${esc(S.cl.id)}' autocomplete='off'></label><div class='row end'><button type='button' class='btn' data-act='fechar'>Cancelar</button><button class='btn danger'>Apagar cluster</button></div></form>`)},
  abrirReg(el){modalReg(el.dataset.id)},
  async delReg(el){if(!await confirmar('Apagar registro','Esta ação gera um commit e não pode ser desfeita pelo painel.','Apagar',true))return;try{await api('DELETE',`/clusters/${T.c}/tabelas/${T.t}/registros/${el.dataset.id}`);toast('Registro apagado');await carregaRegs()}catch(e){toast(e.message,'erro')}},
  async delTabela(){if(!await confirmar('Apagar tabela',`Remove a tabela ${T.t} e todos os registros.`,'Apagar tabela',true))return;try{await api('DELETE',`/clusters/${T.c}/tabelas/${T.t}`);toast('Tabela apagada');location.hash='#/c/'+T.c}catch(e){toast(e.message,'erro')}},
  campos(){modal(`<h3>Campos da tabela</h3><form id='fCampos'><label>Campos (separados por vírgula)<input name='campos' class='mono' value='${esc((T.meta.campos||[]).map(c=>c.nome+':'+c.tipo).join(', '))}' placeholder='nome, email, idade:numero'></label><p class='hint'>Tipos: texto, numero, booleano, data. Registros já salvos não são alterados.</p><div class='row end'><button type='button' class='btn' data-act='fechar'>Cancelar</button><button class='btn primary'>Salvar</button></div></form>`)},
  async histTabela(){
    const o=modal(`<h3>Histórico</h3><p class='mut'>Commits que alteraram esta tabela.</p><div class='hist'><p class='hint'>Carregando…</p></div>`,true);
    try{const {commits}=await api('GET',`/clusters/${T.c}/tabelas/${T.t}/historico`);o.querySelector('.hist').innerHTML=commits.length?commits.map(c=>`<a href='${esc(c.url)}' target='_blank' rel='noopener'><b>${esc(c.mensagem)}</b><span class='mut mono' style='font-size:12.5px'>${esc(c.sha)} · ${esc(c.autor||'')} · ${fmt(c.data)}</span></a>`).join(''):"<p class='hint'>Sem commits ainda.</p>"}catch(e){o.querySelector('.hist').innerHTML=`<p class='err'>${esc(e.message)}</p>`}
  },
  async exp(el){
    const f=el.dataset.f;
    const r=await fetch(`/api/clusters/${T.c}/tabelas/${T.t}/exportar?formato=${f}`,{headers:{'x-api-key':store.get(KEY)}});
    if(!r.ok)return toast('Falha ao exportar','erro');
    const b=await r.blob();const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`${T.t}.${f}`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  },
  async pag(el){T.offset=Math.max(0,T.offset+(+el.dataset.d)*T.limit);try{await carregaRegs()}catch(e){toast(e.message,'erro')}}
};
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(el&&actions[el.dataset.act]){e.preventDefault();actions[el.dataset.act](el,e)}});

document.addEventListener('input',e=>{
  const t=e.target;
  if(t.name==='nome'&&$('#slugPrev'))$('#slugPrev').textContent=slug(t.value)||'meu-negocio';
  if(t.name==='senha'&&$('#meter')){
    const v=t.value;let s=0;if(v.length>=8)s++;if(v.length>=12)s++;if(/[A-Z]/.test(v)&&/[a-z]/.test(v))s++;if(/\d/.test(v)&&/[^A-Za-z0-9]/.test(v))s++;
    document.querySelectorAll('#meter i').forEach((b,i)=>b.classList.toggle('on',i<s));
    $('#meterTxt').textContent=!v?'Mínimo de 8 caracteres':['Fraca','Razoável','Boa','Forte','Forte'][Math.max(0,s)]+' · guardada só como hash';
  }
  if(t.id==='busca'){clearTimeout(tm);tm=setTimeout(async()=>{T.q=t.value.trim();T.offset=0;try{await carregaRegs()}catch(err){toast(err.message,'erro')}},300)}
});

document.addEventListener('submit',async e=>{
  const f=e.target;e.preventDefault();
  const btn=f.querySelector('button:not([type=button])');if(btn)btn.disabled=true;
  try{
    if(f.id==='fLogin'){
      const k=f.elements.chave.value.trim();store.set(KEY,k);
      try{await api('GET','/status');location.hash='#/'}catch(err){store.del(KEY);$('#loginErr').textContent=err.message}
    }else if(f.id==='fNovo'){
      const nome=f.elements.nome.value.trim();
      await api('POST','/clusters',{nome,icone:N.icone,senha:f.elements.senha.value,ips:N.ips,tabelas:N.tabelas});
      toast('Cluster criado');location.hash='#/c/'+slug(nome);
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
      const b=$('.head .badge');if(b)b.textContent=T.meta.registros+' registros';
    }
  }catch(err){toast(err.message,'erro');if(err.status===401&&f.id!=='fLogin'){store.del(KEY);location.hash='#/login'}}
  if(btn)btn.disabled=false;
});
