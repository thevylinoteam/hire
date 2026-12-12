import Provider from './Provider';
import {url,key} from './config';
export const dynamic='force-dynamic';
export const metadata={title:'Provider access | VYLINO Hire'};
export default async function AccountPage(){
 let ready=false;
 try{
  const res=await fetch(url+'/auth/v1/settings',{headers:{apikey:key},cache:'no-store',signal:AbortSignal.timeout(4000)});
  if(res.ok){
   const config=await res.json();
   ready=config.external?.email===true && config.mailer_autoconfirm===false && config.disable_signup===false;
  }
 }catch{}
 if(ready && process.env.HIRE_EMAIL_OTP_READY!=='false')return <Provider/>;
 return <main className="hireJoin"><a href="/" className="hireLogo"><img src="/vylino-hire.webp" width="720" height="240" alt="VYLINO Hire"/></a><section>
 <p className="eyebrow ink">PROVIDER ACCESS</p><h1>Apply for early access.</h1>
 <p>Account sign-in is {ready?'in preparation':'currently unavailable'}. Developers, studios and agencies can still send an application for manual review.</p>
 <div><a className="btn" href="/join">Start application →</a></div>
 <p>Already applied? Contact <a href="mailto:contact@vylino.com">contact@vylino.com</a> for an update.</p></section></main>
}
