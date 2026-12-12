'use client';
import {useState,useRef} from 'react';

const fields=[
 ['Name or agency','text'],['Provider type',['Independent professional','Studio','Agency']],
 ['Business email','email'],['Based in','text','City and country'],
 ['Primary service',['WordPress','Shopify','Custom development','SEO','Digital marketing']],
 ['Markets served',['India','International','India and international']],
 ['Starting price','text','Include currency and project or monthly rate'],
 ['Portfolio link 1','url','https://'],['Portfolio link 2','url','https://'],
 ['Your role in these projects','text','Briefly describe your work on each project']
];
function portfolio(value){
 try {
  const u=new URL(value);
  if(u.protocol!=='https:'||!u.hostname.includes('.')||u.username||u.password)return '';
  return u.origin+u.pathname.replace(/\/+$/,'')+u.search;
 } catch {return ''}
}
export default function Application({email,submit,busy,failure}){
 const [values,set]=useState(fields.map((_,i)=>i===2?email:'')), [step,go]=useState(0),[error,warn]=useState(''),[ok,agree]=useState(false);
 const title=useRef(null);
 function move(n){warn('');go(n);requestAnimationFrame(()=>title.current?.focus())}
 function next(e){
  e.preventDefault();
  if(step===2)return;
  if(values.slice(step?4:0,step?10:4).some(v=>!v.trim()))return warn('Complete all fields before continuing.');
  if(step){
   const a=portfolio(values[7]),b=portfolio(values[8]);
   if(!a||!b||a===b)return warn('Provide two different public HTTPS portfolio links.');
   if(!ok)return warn('Please confirm permission to share your work.');
  }
  move(step+1);
 }
 const body=fields.map(([label],i)=>label+': '+values[i].trim()).join('\n')+'\nI have permission to share these samples and agree to be contacted about this application.';
 return <section>
 <p className="eyebrow ink" aria-live="polite">PROVIDER APPLICATION · 0{step+1} / 03</p>
 <h1 ref={title} tabIndex={-1}>{['Introduce yourself.','Show your work.','Review your application.'][step]}</h1>
 <p>{['Free early access for developers and marketing agencies. Your verified email will be used for this application.','Share two public examples. Leave out passwords, private client data and confidential links.','Submit to save your details privately for VYLINO review. VYLINO reviews applications manually. This does not create a public listing or an account.'][step]}</p>
 {step<2?<form onSubmit={next} key={step}>
 {fields.map(([label,type,hint],i)=>(i<4)===(step===0)?<label key={label}>{label}
 {Array.isArray(type)?<select required value={values[i]} onChange={e=>set(values.map((v,j)=>i===j?e.target.value:v))}><option value="">Select one</option>{type.map(t=><option key={t}>{t}</option>)}</select>:
 <input readOnly={i===2} required type={type} placeholder={hint} maxLength={i===9?200:type==='url'?220:90} value={values[i]} onChange={e=>set(values.map((v,j)=>i===j?e.target.value:v))}/>}</label>:null)}
 {step===1&&<label className="permission"><input type="checkbox" checked={ok} required onChange={e=>agree(e.target.checked)}/> I have permission to share these samples and agree to be contacted about my application.</label>}
 {error&&<p role="alert">{error}</p>}
 <div>{step===1&&<button className="btn" type="button" onClick={()=>move(0)}>Back</button>}<button className="btn" type="submit">{step?'Review application':'Continue'} →</button></div>
 </form>:<>
 <pre>{body}</pre>
 <div><button disabled={busy} className="btn" onClick={()=>move(1)}>Edit</button><button className="btn" disabled={busy} onClick={()=>submit(values.map(v=>v.trim()))}>{busy?'Saving…':'Submit for review'}</button></div>
 {failure&&<p role="alert">{failure}</p>}
 </>}
 </section>
}
