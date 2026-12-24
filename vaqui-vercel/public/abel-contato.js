(()=>{
const brand=document.currentScript.dataset.marca
const api='https://abel-contatos.grupo-abel.workers.dev'
const labels={vaqui:['Anunciar na VAQUI News','Publicidade e patrocínio','Contato editorial','#17232e'],imograu:['Anuncie aqui','Anunciar no portal','Dúvida sobre os dados','#112939'],tensorama:['Tenho interesse no livro','Interesse no livro','Compra institucional','#1c1b32']}
const notice='Ao enviar, você solicita atendimento desta marca pela Central do Grupo Abel. Usaremos seus dados para qualificar e responder ao pedido. Não envie senhas ou informações confidenciais.'
function setup(){
 if(document.querySelector('[data-abel-ready]'))return
 let f=document.querySelector('.rinder-contact-form,#veltrak-briefing,#diagnostic-form')
 let status,dialog
 if(labels[brand]){
 const [title,a,b,color]=labels[brand]
 dialog=document.createElement('dialog')
 dialog.dataset.abelReady='true'
 dialog.style.cssText='position:fixed;inset:0;margin:auto;padding:0;width:min(445px,94vw);max-height:92dvh;border:none;border-radius:18px;color:#16212d;background:white;box-shadow:0 16px 65px #0003;overflow:auto'
 dialog.innerHTML=`<style>dialog[data-abel-ready]::backdrop{background:#10203099}#abel-form{display:grid;gap:11px;text-align:left;padding:24px;font:15px/1.4 system-ui;background:white;color:#16212d}#abel-form input,#abel-form textarea,#abel-form select{display:block;width:100%;font:16px system-ui;color:#16212d;background:white;padding:9px;border-radius:7px;border:1px solid #bec7cc;box-sizing:border-box}#abel-form button{cursor:pointer;padding:10px;border:0;border-radius:8px;background:${color};color:white;font:600 15px system-ui}#abel-form label{font:500 14px system-ui;color:#16212d}#abel-form small{font:13px/1.35 system-ui;color:#435667}</style>
 <form id="abel-form" method="dialog"><div style="display:flex;justify-content:space-between;align-items:center"><strong style="font-size:19px">${title}</strong><button type="button" aria-label="Fechar">×</button></div>
 <label>Assunto<select name="interest"><option>${a}</option><option>${b}</option></select></label>
 <label>Nome<input name="name" autocomplete="name" required maxlength="100"></label><label>E-mail<input name="email" required type="email" autocomplete="email" maxlength="254"></label><label>Empresa ou instituição (opcional)<input name="company" maxlength="150"></label>
 <label>Mensagem (opcional)<textarea rows="2" name="message" maxlength="1500"></textarea></label>
 <small>${notice}</small><label style="display:flex;gap:8px;align-items:flex-start;font:13px/1.35 system-ui;color:#16212d"><input type="checkbox" name="consent" required style="width:auto;margin:3px 0 0"><span>Li e concordo com o uso dos meus dados para este atendimento.</span></label><button type="submit">Enviar pedido</button><div role="status" aria-live="polite"></div></form>`
 document.body.append(dialog)
 f=dialog.querySelector('form');status=f.querySelector('[role=status]')
 f.querySelector('button').onclick=()=>dialog.close()
 const open=()=>{status.textContent='';dialog.showModal()}
 const targets=brand==='imograu'?[...document.querySelectorAll('.ad-slot p')]:brand==='vaqui'?[document.querySelector('footer'),document.querySelector('header .actions')]:[document.querySelector('.about-inner .button')]
 for(const t of targets){
 if(!t)continue
 const btn=document.createElement('button');btn.type='button';btn.textContent=title;btn.dataset.abelOpen='true'
 btn.style.cssText='display:inline-flex;align-items:center;justify-content:center;cursor:pointer;border-radius:30px;border:1px solid currentColor;font:600 14px system-ui;padding:11px 16px;background:'+color+';color:white;pointer-events:auto;position:relative;z-index:2;max-width:100%;margin:4px;white-space:normal'
 btn.onclick=open
 if(brand==='vaqui'){t.style.flexWrap='wrap';t.append(btn)}else t.replaceWith(btn)
 }
 }else{
 if(!f)return
 f.dataset.abelReady='true'
 status=f.querySelector('[role=status]')
 if(brand==='veltrak'){
 const btn=f.querySelector('button[type=submit],button:not([type])')
 const text=document.createElement('small');text.textContent=notice;text.style.cssText='display:block;color:#4a535c;font:14px/1.4 system-ui;max-width:100%'
 btn.before(text)
 }
 }
 const trap=document.createElement('input');trap.name='abel_guard';trap.hidden=true;trap.autocomplete='off';trap.tabIndex=-1;f.append(trap)
 let id,busy=false
 f.addEventListener('input',()=>{if(!busy)id=null})
 f.addEventListener('submit',async e=>{
 e.preventDefault();e.stopImmediatePropagation()
 if(busy||trap.value||f.elements.fax?.value)return
 const fd=new FormData(f),v=k=>String(fd.get(k)||'').trim()
 const vel=brand==='veltrak',pro=brand==='prospett',rin=brand==='rinder'
 const choice=k=>f.elements[k]?.value?f.elements[k].selectedOptions[0].textContent.trim():''
 const message=vel?[choice('property_type'),v('preferred_date'),v('message')].filter(Boolean).join(' • '):pro?v('website'):v('mensagem')||v('message')
 const interest=vel?choice('service')||'Inspeção visual':pro?v('objective'):rin?'Contato técnico':v('interest')
 const data={id:id??=crypto.randomUUID(),name:v('name')||v('nome')||v('full_name'),phone:v('phone')||v('telefone'),email:v('email'),company:v('company')||v('empresa')||v('zip'),interest,message,utm:(new URLSearchParams(location.search).get('utm_source')||'').slice(0,150),consent:f.elements.consent?f.elements.consent.checked===true:true}
 const btn=f.querySelector('button[type=submit]')||f.querySelector('button')
 if(!data.name||!data.email){status.textContent='Informe seu nome e e-mail.';return}
 busy=true;btn.disabled=true;status.textContent='Enviando…'
 try{
 const r=await fetch(api+'/lead/'+brand,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(18000)})
 if(!r.ok||!(await r.json()).ok)throw Error()
 status.textContent='Pedido recebido. Vamos responder pelo contato informado.'
 if(pro||vel){
 const link=document.createElement('a');link.style.cssText='display:block;text-decoration:underline;color:inherit;margin-top:8px'
 if(pro){link.href='https://wa.me/5551995501677?text='+encodeURIComponent('Olá, sou '+data.name+' da '+data.company+'. '+interest);link.textContent='Continuar no WhatsApp';link.target='_blank';link.rel='noopener'}
 else{link.download='resumo-aplicacao-veltrak.txt';link.href='data:text/plain;charset=utf-8,'+encodeURIComponent([data.name,data.company,data.email,data.phone,interest,message].join('\n'));link.textContent='Baixar resumo'}
 status.append(link)
 }
 f.reset();id=null
 }catch{status.textContent='Não foi possível confirmar o envio. Confira os dados e tente novamente.'}
 finally{busy=false;btn.disabled=false}
 },true)
}
if(brand==='vaqui'&&!document.querySelector('footer')){
 const observer=new MutationObserver(()=>{if(document.querySelector('footer')){observer.disconnect();setup()}})
 observer.observe(document.body,{childList:true,subtree:true})
}else setup()
})()
