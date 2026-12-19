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
  if(old!==user?.id){remoteRows=[];$("#onlineTab").hidden=true;switchSource("local");version++;$("#remote").replaceChildren();notice("");if($("#sendCloud"))$("#sendCloud").disabled=false;setTimeout(list,0)}
  update();
 });
}

