import {url,key} from '../account/config';
import Browse from './Browse';
export const dynamic='force-dynamic';
export const metadata={title:'Developers and agencies | VYLINO Hire'};
export default async function Directory(){
 let rows=null;
 try{
 const res=await fetch(url+'/rest/v1/hire_directory?select=listing,details&order=listing',{cache:'no-store',headers:{apikey:key},signal:AbortSignal.timeout(6000)});
 if(res.ok)rows=await res.json()
 }catch{}
 return <main className="hireJoin hireSearch">
 <header className="nav"><a href="/" className="hireLogo"><img src="/vylino-hire.webp" width="720" height="240" alt="VYLINO Hire"/></a><a href="/account" className="btn">Provider access</a></header>
 <section><p className="eyebrow ink">PROVIDER DIRECTORY</p><h1>Find a developer or agency.</h1>
 {rows?<Browse rows={rows}/>:<p role="alert">The directory is temporarily unavailable. <a href="/directory">Try again</a></p>}
 </section><a href="/">← Back to VYLINO Hire</a></main>
}