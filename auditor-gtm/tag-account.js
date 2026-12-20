// Configure apenas dados públicos. Mantenha vazio para usar somente o modo local.
const configGTM={url:"https://omskzselhlogliitkigp.supabase.co",publishableKey:"sb_publishable_YlVSCOtFzjecMYT9mP2FTw_kuuYygyI"};
if(configGTM.url && configGTM.publishableKey.startsWith("sb_publishable_")){
 const sdk=document.createElement("script");
 sdk.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js";
 sdk.integrity="sha384-FwcSWLQVADltHPNUvAcFYVAWQOxfo21+ooyn1d4/w2k41CctUzs4Fn9o3nO11RE7";
 sdk.crossOrigin="anonymous";
 sdk.onload=()=>startCloud(window.supabase.createClient(configGTM.url,configGTM.publishableKey,{auth:{flowType:"pkce",storageKey:"mktek-gtm-session",storage:sessionStorage}}));
 sdk.onerror=()=>$("#cloud").textContent="Login indisponível. O modo local continua disponível.";
 document.head.append(sdk);
}
function startCloud(client){
 const panel=$("#cloud");
 panel.innerHTML='<h2>Minha conta</h2><p id="identity"></p><button class="btn pri" id="login">Criar conta ou entrar com Google</button><button class="btn" id="logout" hidden>Sair</button><p role="status" id="notice"></p><div id="remote"></div>';
 let user=null,version=0;
 const notice=t=>$("#notice").textContent=t;
 const redirectTo=location.origin+location.pathname;
 $("#login").onclick=async()=>{
  const {error}=await client.auth.signInWithOAuth({provider:"google",options:{redirectTo}});
  if(error)notice("Falha ao iniciar o login.");
 };
 $("#logout").onclick=async()=>{
  const {error}=await client.auth.signOut({scope:"local"});
  if(error)notice("Falha ao sair. Tente novamente.");
 };
 function update(){
  const b=$("#sendCloud");if(b)b.hidden=!user;
 }
 new MutationObserver(update).observe($("#res"),{childList:true,subtree:true});
 async function list(){
  const current=++version,box=$("#remote");box.replaceChildren();
  if(!user)return;
  const {data,error}=await client.from("gtm_audits").select("id,created_at,label,score,tags,alerts,priorities").eq("owner_id",user.id).order("created_at",{ascending:false}).limit(100);
  if(current!==version)return;
  if(error){notice("Não foi possível carregar o histórico da conta.");return}
  remoteRows=data.map(x=>({id:x.id,label:x.label,date:Date.parse(x.created_at),tags:x.tags,alerts:x.alerts,score:x.score,top:x.priorities}));
  removeRemote=async id=>{
    if(current!==version||!user||!confirm("Excluir este resumo da conta?"))return;
    const {error}=await client.from("gtm_audits").delete().eq("id",id).eq("owner_id",user.id);
    if(error)notice("Não foi possível excluir.");else await list();
  };
  $("#onlineTab").hidden=false;
  box.innerHTML='<a class="hlink" href="#history">Ver histórico na nuvem →</a>';
  box.querySelector("a").onclick=()=>switchSource("cloud");
  if(source==="cloud")refreshHistory();
 }
 $("#res").addEventListener("click",async e=>{
  const b=e.target;
  if(b.id!=="sendCloud"||!user||!R||example)return;
  const label=$("#project").value.trim(),msg=$("#saved");
  if(!label){msg.textContent="Preencha o nome do projeto.";return}
  const uid=user.id;b.disabled=true;
  const {error}=await client.from("gtm_audits").insert({label,score:R.score,tags:R.c.tags.length,alerts:R.F.length,priorities:R.F.slice(0,3).map(f=>f.t)});
  if(uid!==user?.id)return;
  b.disabled=!error;msg.textContent=error?"Falha ao salvar na conta.":"Resumo salvo na nuvem.";
  if(!error){await list();if(uid===user?.id&&!$("#onlineTab").hidden)switchSource("cloud",keyOf(label))}
 });
 client.auth.onAuthStateChange((event,session)=>{
  const old=user?.id;user=session?.user??null;
  $("#identity").textContent=user?"Conta conectada · "+user.email+". Só o resumo enviado pelo botão Salvar na nuvem fica na conta.":"Entre para salvar resumos na nuvem. O histórico local continua separado e visível neste navegador.";
  $("#login").hidden=!!user;$("#logout").hidden=!user;
  const profile=user?.user_metadata||{},avatar=$("#avatar");
  $("#who").textContent=profile.full_name||profile.name||user?.email||"Minha conta";
  avatar.hidden=true;avatar.removeAttribute("src");
  if(/^https:\/\/lh[0-9]+\.googleusercontent\.com\//.test(profile.avatar_url||"")){avatar.onload=()=>avatar.hidden=false;avatar.src=profile.avatar_url}
  if(old!==user?.id){clientSync(client,user);remoteRows=[];$("#onlineTab").hidden=true;switchSource("local");version++;$("#remote").replaceChildren();notice("");if($("#sendCloud"))$("#sendCloud").disabled=false;setTimeout(list,0)}
  update();
 });
}


function clientSync(client,user){
 const sales=$("#sales");
 $("#clientSync")?.dispose?.();
 if(!user||!sales)return;
 const box=document.createElement("details");box.id="clientSync";box.className="gloss";
 box.innerHTML='<summary>Sincronizar anunciantes com minha conta</summary><p>Escolha uma página salva. Cada envio inclui empresa, URL, etapa, próxima ação e data de retorno. Notas, mensagens e diagnósticos ficam neste navegador. As cópias locais permanecem após sair.</p><label>Cadastro local<select id="syncChoice"></select></label><div class="hrow"><button class="btn" id="syncSend">Enviar para a conta</button><button class="btn" id="syncList">Ver cópias da conta</button></div><p role="status"></p><div id="syncRows"></div>';
 sales.querySelector("#totals").before(box);
 const choice=$("#syncChoice"),status=box.querySelector("[role=status]"),rows=$("#syncRows");
 const refresh=()=>{
 const selected=choice.value;
 choice.replaceChildren(new Option("Selecione um anunciante",""));
 try{for(const x of leads())if(x.source.startsWith("https://"))choice.add(new Option(x.company+" · "+x.source,x.id));choice.value=selected||""}catch{status.textContent="Armazenamento local indisponível."}
 };
 box.ontoggle=refresh;
 const monitor=new MutationObserver(()=>{if(box.isConnected)refresh();else monitor.disconnect()});
 box.dispose=()=>{monitor.disconnect();box.remove()};
 monitor.observe($("#leadList"),{childList:true});refresh();
 const table=()=>client.from("tag_clients");
 const own=q=>q.eq("owner_id",user.id);
 const fields="source,company,stage,due,action,revision";
 const describe=x=>[x.company,x.source,stages[x.stage],fmtDate(x.due),x.action||"Sem próxima ação"].join(" · ");
 let busy=false;
 async function run(task){
 if(busy||!box.isConnected)return;
 busy=true;status.textContent="Consultando…";
 try{await task()}catch{status.textContent="Não foi possível concluir. Atualize as cópias e confira sua conexão e a conta."}finally{busy=false}
 }
 async function list(){
 const {data,error}=await own(table().select(fields)).order("company").limit(100);
 if(error)throw error;
 if(!box.isConnected)return;
 rows.replaceChildren();
 status.textContent=data.length?"Cópias da conta · até 100 por ordem de nome":"Nenhum cadastro na conta.";
 for(const x of data){
 const card=document.createElement("article");card.className="record";
 const line=document.createElement("p");line.textContent=describe(x);line.style.overflowWrap="anywhere";card.append(line);
 function button(label,task){const b=document.createElement("button");b.className="btn";b.textContent=label;b.onclick=()=>run(task);card.append(b)}
 button("Trazer para este navegador",async()=>{
 const all=leads(),old=all.find(y=>y.source===x.source);
 if(!confirm((old?"Substituir os campos comerciais locais? Notas e histórico serão preservados.":"Salvar neste navegador?")+"\n"+describe(x))){status.textContent="Operação cancelada.";return}
 const item={id:crypto.randomUUID(),day:localDay(),waiting:true,tests:"",findings:"Aguardando primeira análise",note:"",message:"",...old,company:x.company,source:x.source,stage:x.stage,due:x.due||"",action:x.action,updated:new Date().toISOString()};
 localStorage.setItem(leadKey,JSON.stringify([...all.filter(y=>y.id!==item.id),item]));drawLeads();status.textContent="Cadastro salvo neste navegador.";
 });
 button("Excluir da conta",async()=>{
 if(!confirm("Excluir somente a cópia da conta?\n"+describe(x))){status.textContent="Operação cancelada.";return}
 const r=await own(table().delete()).eq("source",x.source).eq("revision",x.revision).select("source").single();
 if(r.error)throw r.error;await list();
 });
 rows.append(card)
 }
 }
 $("#syncList").onclick=()=>run(list);
 $("#syncSend").onclick=()=>run(async()=>{
 const x=leads().find(y=>y.id===choice.value);
 if(!x){status.textContent="Selecione uma página salva no navegador.";return}
 const {data,error}=await own(table().select(fields)).eq("source",x.source).maybeSingle();
 if(error)throw error;
 if(!box.isConnected)return;
 if(!confirm("Conta "+(user.email||"conectada")+"\n"+(data?"Substituir esta cópia?\n"+describe(data)+"\n":"Enviar cadastro?\n")+"\nDados a enviar\n"+describe(x))){status.textContent="Operação cancelada.";return}
 const values={company:x.company,action:x.action,stage:x.stage,due:x.due||null,revision:crypto.randomUUID()};
 const q=data?own(table().update(values)).eq("source",x.source).eq("revision",data.revision):table().insert({...values,source:x.source,owner_id:user.id});
 const saved=await q.select("source").single();if(saved.error)throw saved.error;
 await list();status.textContent="Cadastro enviado para a conta.";
 });
}
