'use client';
import {useState} from 'react';
import Campaign from './Campaign';
import Trial from './Trial';
import Application from './Application';
import {url,key} from './config';
async function request(path,body,token){
 const response=await fetch(url+path,{
  method:body?'POST':'GET',cache:'no-store',credentials:'omit',
  headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
  body:body?JSON.stringify(body):undefined
 });
 if(!response.ok)throw new Error(response.status===429?'Please wait before requesting another code.':
  response.status===409?'An application already exists. Sign in again to view it.':
  response.status===401?'Session expired. Sign in again.':'Request unsuccessful. Check your details and try again.');
 return [201,204].includes(response.status)?null:response.json();
}
export default function Account(){
 const [email,setEmail]=useState(''),[sent,setSent]=useState(false),[session,setSession]=useState(null);
 const [queue,setQueue]=useState(null);
 const [record,setRecord]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function run(action){
  if(busy)return;
  setBusy(true);setError('');
  try{await action()}catch(e){setError(e instanceof TypeError?'Connection failed. Please try again.':e.message)}
  finally{setBusy(false)}
 }
 async function auth(e){
  e.preventDefault();
  const code=new FormData(e.currentTarget).get('code');
  await run(async()=>{
   if(!sent){
    await request('/auth/v1/otp',{email:email.trim(),create_user:true});
    setSent(true);return;
   }
   const data=await request('/auth/v1/verify',{email:email.trim(),token:code.trim(),type:'email'});
   if(!data.access_token||!data.user?.email_confirmed_at)throw new Error('Please verify your email first.');
   const admin=await request('/rest/v1/rpc/hire_reviewer',{},data.access_token);
   const rows=await readRows(data.access_token);
   if(admin)setQueue(rows);
   setRecord(rows[0]||null);
   setSession({email:data.user.email,token:data.access_token});
  })
 }
 function readRows(token){return request('/rest/v1/hire_applications?select=listing,status,profile,submitted_at,publish_ok,review_note&order=submitted_at.desc',null,token)}
 function decide(row,choice,note=''){
  return run(async()=>{
   await request('/rest/v1/rpc/hire_action',{target:row.listing,choice,expected:row.status,note},session.token);
   const rows=await readRows(session.token);
   if(queue)setQueue(rows);else setRecord(rows[0]);
  })
 }
 function submit(profile){
  return run(async()=>{
   await request('/rest/v1/hire_applications',{profile},session.token);
   setRecord((await readRows(session.token))[0]);
  })
 }
 if(!url||!key||!key.startsWith('sb_publishable_'))return <main className="hireJoin"><a href="/join">Apply by email →</a></main>;
 return <div className="hireJoin">
 <a href="/" className="hireLogo"><img src="/vylino-hire.webp" width="720" height="240" alt="VYLINO Hire"/></a>
 {session?<><p>{session.email} · <button disabled={busy} onClick={async()=>{try{await request('/auth/v1/logout?scope=local',{},session.token)}finally{window.location.replace('/account')}}}>Sign out</button></p>
 {error&&<p role="alert">{error}</p>}
 {queue?<section><p>VYLINO HIRE · ADMIN</p><h1>Review applications</h1>
 <p>{queue.filter(x=>x.status==='pending').length} pending · {queue.length} total</p>
 {queue.map(row=><article className="reviewItem" key={row.listing+row.status}>
 <p>{row.status.replaceAll('_',' ')} · {row.publish_ok?'Publication permitted':'Private only'}</p>
 <h3>{row.profile[0]}</h3>
 <pre>{row.profile.slice(1).join('\n')}</pre>
 {row.review_note&&<p>Previous note: {row.review_note}</p>}
 <form onSubmit={e=>{e.preventDefault();const data=new FormData(e.currentTarget);const choice=data.get('choice');if(window.confirm('Change status to '+choice.replaceAll('_',' ')+'? The applicant will see your note.'))decide(row,choice,data.get('note').trim())}}>
 <label>Decision<select name="choice" required defaultValue=""><option value="" disabled>Select a decision</option>{['approved','changes_requested','declined'].filter(x=>x!==row.status).map(x=><option value={x} key={x}>{x.replaceAll('_',' ')}</option>)}</select></label>
 <label>Note for the applicant<input type="text" name="note" required minLength={3} maxLength={300}/></label><div><button disabled={busy} className="btn">Save decision</button></div></form>
 </article>)}</section>:record?<section><p>PROVIDER DASHBOARD</p><h1>{record.profile[0]}</h1>
 <p role="status">Application status: {record.status.replaceAll('_',' ')}</p>
 <p>{record.profile[4]} · {record.profile[5]}</p>
 {record.review_note&&<p>Review note: {record.review_note}</p>}
 <article className="reviewItem"><h3>Directory visibility</h3>
 <p>{record.publish_ok?(record.status==='approved'?'Listed in the directory.':'Publication permitted once approved.'):'Private. You can allow publication after review.'}</p>
 <p>Only the fields below will be listed. Check that they contain no private information.</p>
 <pre>{record.profile.filter((_,i)=>i!==2).join('\n')}</pre>
 <div><button className="btn" disabled={busy} onClick={()=>decide(record,record.publish_ok?'opt_out':'opt_in')}>{record.publish_ok?'Withdraw permission':'Allow publication if approved'}</button></div>
 <a href="/directory">Browse directory →</a></article>
 <p>For corrections or withdrawal, email contact@vylino.com from your verified address.</p></section>:
 <Application email={session.email} submit={submit} busy={busy} failure={error}/>}
 <Campaign request={request} token={session.token} record={record} queue={queue}/><Trial token={session.token} request={request}/></>:
 <section><p>PROVIDER ACCESS</p><h1>{sent?'Check your inbox.':'Your provider account.'}</h1>
 <form onSubmit={auth}>
 {sent?<><p>Enter the code sent to {email}. Check your spam folder if it hasn’t arrived.</p><label>Email code<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}" required/></label></>:
 <><p>Sign in or create a free account with a one-time code. Use the same email to check your application later.</p><label>Business email<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label></>}
 <div><button className="btn" disabled={busy}>{busy?'Please wait…':sent?'Verify email':'Email me a code'}</button>
 {sent&&<button type="button" className="btn" disabled={busy} onClick={()=>{setSent(false);setError('')}}>Start over</button>}</div>
 {error&&<p role="alert">{error}</p>}</form><a href="/join">Apply by email instead</a></section>}
 </div>
}