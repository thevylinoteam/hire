'use client';
import {useState} from 'react';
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
   const rows=await request('/rest/v1/hire_applications?select=status,profile,submitted_at',null,data.access_token);
   setRecord(rows[0]||null);
   setSession({email:data.user.email,token:data.access_token});
  })
 }
 function submit(profile){
  return run(async()=>{
   await request('/rest/v1/hire_applications',{profile},session.token);
   setRecord({profile,status:'pending'});
  })
 }
 if(!url||!key||!key.startsWith('sb_publishable_'))return <main className="hireJoin"><a href="/join">Apply by email →</a></main>;
 return <div className="hireJoin">
 <a href="/">VYLINO Hire</a>
 {session?<><p>{session.email} · <button disabled={busy} onClick={async()=>{try{await request('/auth/v1/logout?scope=local',{},session.token)}finally{window.location.replace('/account')}}}>Sign out</button></p>
 {record?<section><p>PROVIDER DASHBOARD</p><h1>{record.profile[0]}</h1>
 <p role="status">Application status: {record.status.replaceAll('_',' ')}</p>
 <p>{record.profile[4]} · {record.profile[5]}</p>
 <p>For corrections or withdrawal, email contact@vylino.com from your verified address.</p></section>:
 <Application email={session.email} submit={submit} busy={busy} failure={error}/>}</>:
 <section><p>PROVIDER ACCESS</p><h1>{sent?'Check your inbox.':'Your provider account.'}</h1>
 <form onSubmit={auth}>
 {sent?<><p>Enter the code sent to {email}. Check your spam folder if it hasn’t arrived.</p><label>Email code<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}" required/></label></>:
 <><p>Sign in or create a free account with a one-time code. Use the same email to check your application later.</p><label>Business email<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label></>}
 <div><button className="btn" disabled={busy}>{busy?'Please wait…':sent?'Verify email':'Email me a code'}</button>
 {sent&&<button type="button" className="btn" disabled={busy} onClick={()=>{setSent(false);setError('')}}>Start over</button>}</div>
 {error&&<p role="alert">{error}</p>}</form><a href="/join">Apply by email instead</a></section>}
 </div>
}