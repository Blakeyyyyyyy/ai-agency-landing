'use strict';
const form=document.querySelector('#gift'), btn=form.querySelector('button'), err=document.querySelector('#error');
const live=['https://buildyourjarvisai.com','https://theaiagencybuilder.com'].includes(location.origin) && window.self===window.top;
const variant='christmas-kit-2027', params=new URLSearchParams(location.search);
const tags=new URLSearchParams();
for(const key of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','fbclid']){
 const val=params.get(key);
 if(val && /^[\w .+~-]{1,200}$/.test(val)) tags.set(key,val);
}
if(!tags.has('utm_campaign')) tags.set('utm_campaign',variant);
const token=live?crypto.randomUUID().replaceAll('-',''):'preview';
const eventId='lead-'+token;
let visitor=token;
if(live){
 try{
  visitor=localStorage.getItem('ab_vid')||token;
  localStorage.setItem('ab_vid',visitor);
 }catch{}
 const tracker=document.createElement('script');
 tracker.src='https://app.usecortana.ai/api/hub/v1/cmvg29b6a0003na02hp89az20';
 document.head.append(tracker);
}
const relay='https://blake-discord-relay.vercel.app/api/';
const post=(url,data,headers={})=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(data),signal:AbortSignal.timeout(12000)});
async function save(name,email,phone,country,sms){
 // Reuse the public /go/ waitlist config without executing its scripts.
 const response=await fetch('/go/',{signal:AbortSignal.timeout(9000)});
 if(!response.ok) throw Error();
 const markup=(await response.text()).split('id="mwrap"')[1];
 if(!markup || !markup.includes(relay+'create-lead')) throw Error();
 const hooks=[...markup.matchAll(/fetch\('(https:\/\/services\.leadconnectorhq\.com\/hooks\/[\w/-]+)'/g)].map(m=>m[1]);
 if(hooks.length!==2 || !markup.includes('tag=organic-waitlist') || !markup.includes('tag=applied-super-hot')) throw Error();
 const config=markup.match(/var U="(https:\/\/[a-z0-9]+\.supabase\.co)", K="([\w.-]+)"/);
 if(!config) throw Error();
 const write=(table,data)=>post(config[1]+'/rest/v1/'+table,data,{apikey:config[2],Authorization:'Bearer '+config[2],Prefer:'return=minimal'});
 const saved=await write('waitlist',{name,email,source:variant});
 if(!saved.ok && saved.status!==409) throw Error();
 const receipt={at:new Date().toISOString(),event_id:eventId,phone,sms,
  request:document.querySelector('#call-copy').textContent,
  sms_text:document.querySelector('#sms-copy').textContent,
  cost_text:form.elements.cost.labels[0].textContent};
 const fields={gift_consent:JSON.stringify(receipt),phone,cost_ack:'yes',sms_consent:sms,call_requested:'yes',gift_claim:JSON.stringify({variant,visitor,event_id:eventId,minimum_monthly_cost_acknowledged:50,...Object.fromEntries(tags)})};
 const events=await write('waitlist_events',Object.entries(fields).map(([question,answer])=>({name,email,question,answer})));
 if(!events.ok) throw Error();
 const lead=await post(relay+'create-lead',{name,email,phone,country,cost_ack:'yes',source:variant,variant,visitor,page_version:variant,event_id:eventId,source_url:location.origin+'/christmas/?'+tags,sms_consent:sms,call_requested:'yes'});
 if(!lead.ok) throw Error();
 const result=await lead.json().catch(()=>null);
 if(result && (result.error || result.ok===false || result.success===false)) throw Error();
 // Both application tags used by /go/. No video-watch or SMS consent fabricated.
 const tag=(url,values)=>fetch(url,{method:'POST',mode:'no-cors',body:new URLSearchParams(values),keepalive:true}).catch(()=>{});
 tag(hooks[0],{name,email,phone,sms_consent:sms,call_requested:'yes',source:variant,tag:'organic-waitlist'});
 tag(hooks[1],{name,email,phone,sms_consent:sms,call_requested:'yes',tag:'applied-super-hot',event:'applied'});
 await write('waitlist_events',[
  {name,email,question:'landing_apply',answer:'1'},
  {name,email,question:'gift_setter_confirmed',answer: eventId}
 ]).catch(()=>{});
 let target='/confirm-go/';
 try{
  localStorage.setItem('waitlist.joined','1');
  localStorage.setItem('lead.pending',token);
 }catch{target+='#lead='+token}
 return target;
}
btn.disabled=false;
form.addEventListener('submit',async e=>{
 e.preventDefault();if(btn.disabled)return;
 const {name,email,prefix,phone}=form.elements;
 err.textContent='';
 if(name.value.trim().length<2||!/^\S+@[^@\s]+\.[^@\s]+$/.test(email.value.trim())){
  err.textContent='Check your name and email address.';return;
 }
 const cc=prefix.value;
 let local=phone.value.replace(/[\s().-]/g,'');
 if(local.startsWith(cc))local=local.slice(cc.length);
 if(cc!=='+39')local=local.replace(/^0/,'');
 if(cc==='+1'&&local.length===11&&local.startsWith('1'))local=local.slice(1);
 const lengths={'+1':[10,10],'+44':[9,11],'+61':[9,9],'+64':[7,11],'+353':[7,11],'+91':[10,10],'+92':[9,11],'+880':[8,11],'+63':[9,11],'+62':[8,13],'+60':[7,11],'+65':[8,8],'+27':[9,10],'+234':[8,11],'+254':[9,10],'+233':[9,10],'+971':[8,10],'+966':[8,10],'+49':[9,12],'+33':[9,9],'+31':[9,9],'+34':[9,9],'+39':[8,11],'+48':[9,9],'+55':[10,11],'+52':[10,10],'+81':[9,11],'+82':[8,11],'+94':[9,9],'+977':[9,11]};
 const [min,max]=lengths[cc]||[7,15];
 if(local.length<min||local.length>max||!/^\d+$/.test(local)||cc.length+local.length>16||(cc==='+1'&&!/^[2-9]\d{9}$/.test(local))){
  err.textContent='Check the country code and phone number.';phone.focus();return;
 }
 btn.disabled=true;btn.textContent='One moment…';
 try{
  const target=live?await save(name.value.trim(),email.value.trim().toLowerCase(),cc+' '+local,prefix.selectedOptions[0].dataset.country,form.elements.sms.checked?'yes':'no'):'https://theaiagencybuilder.com/confirm-go/?review=1';
  location.assign(target);
 }catch{
  err.textContent='We couldn’t confirm your request. Check your connection and try again.';
  btn.disabled=false;btn.textContent='Try again →';
 }
});

const popup=document.querySelector('#popup'),claim=document.querySelector('#claim');
claim.onclick=()=>{
 popup.showModal();popup.scrollTop=0;
};
document.querySelector('#close').onclick=()=>popup.close();
popup.onclick=e=>{
 const b=popup.getBoundingClientRect();
 if(e.target===popup&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))popup.close();
};
popup.onclose=()=>{claim.focus()};
claim.disabled=false;
