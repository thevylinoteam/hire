'use client';
import {useState} from 'react';
export default function Campaign({request,token,record,queue}){
 const options=queue||record?.profile[5]==='India and international'?['IN','US']:record?.profile[5]==='India'?['IN']:['US'];
 const [m,market]=useState(options[0]),[info,set]=useState(null),[busy,lock]=useState(false),[msg,note]=useState('');
 const india=m==='IN',floor=india?10:0.5,max=india?500:20;
 const cash=v=>(india?'₹':'$')+(v/100).toFixed(2);
 async function run(op,fields={}){
 lock(true);note('');
 try{
 const rpc=(action,params={})=>request('/rest/v1/rpc/hire_promo',{op:action,m,...params},token);
 if(queue){
 if(op==='test')note(await rpc('test',fields)?'One test visit recorded.':'No deduction. Duplicate or inactive listing.');
 set(await rpc('list'));
 }else{
 set(await rpc(op,fields));if(op==='save')note('Campaign activated.');if(op==='pause')note('Campaign paused.');
 }
 }catch{note('Could not update. Check your market, bid, cap and sign-in.')}finally{lock(false)}
 }
 if(!queue&&(!record?.publish_ok||record.status!=='approved'))return null;
 return <section className="trial"><p className="eyebrow ink">SPONSORED PLACEMENTS · PILOT</p><h2>{queue?'Campaign review':'Your campaign'}</h2>
 <p>Test credits only. Active campaigns compete for three public sponsored slots by service and market. Only reviewer test visits deduct credits. Public visits are free.</p>
 <label>Market<select disabled={busy} value={m} onChange={e=>{market(e.target.value);set(null);note('')}}>{options.map(x=><option key={x} value={x}>{x==='IN'?'India · INR':'United States · USD'}</option>)}</select></label>
 <div><button className="btn" disabled={busy} onClick={()=>run('view')}>{info?'Refresh':'View campaigns'}</button></div>
 <p role="status">{msg}</p>
 {info&&(queue?<>{!info.length&&<p>No sponsored placements in this market.</p>}{info.map(r=><article className="reviewItem" key={r.listing}><p>{r.service} · #{r.slot} · {queue.find(x=>x.listing===r.listing)?.profile[0]}</p><button className="btn" disabled={busy} onClick={()=>run('test',{target:r.listing})}>Record test visit</button></article>)}</>:<>
 <h3>{info.active?(info.rank?'Sponsored #'+info.rank:'Active · outside top three'):'Inactive'}</h3>
 <p>Virtual balance {cash(info.balance)} · Today {cash(info.spent)} · {info.events.length} reviewer visits</p>
 {info.price&&<p>Current test price per visit {cash(info.price)}</p>}
 <form key={m+'-'+info.bid+'-'+info.cap} onSubmit={e=>{e.preventDefault();const v=new FormData(e.currentTarget);run('save',{b:Math.round(Number(v.get('bid'))*100),c:Math.round(Number(v.get('cap'))*100)})}}>
 <label>Maximum bid<input name="bid" type="number" step="0.01" required min={floor} max={max} defaultValue={info.bid?info.bid/100:floor}/></label>
 <label>Daily cap<input name="cap" type="number" step="0.01" required min={floor} max={max} defaultValue={info.cap?info.cap/100:max/5}/></label>
 <p>Daily cap must cover the maximum bid and spend to date today. Resets at midnight in {india?'India':'New York'}.</p>
 <div><button disabled={busy} className="btn">Activate sponsored listing</button>{info.active&&<button disabled={busy} type="button" className="btn" onClick={()=>run('pause')}>Pause</button>}</div></form>
 <details><summary>Test credit history</summary><p>Initial allowance {cash(max*100)}</p>{info.events.map(e=><p key={e.at}>{new Date(e.at).toLocaleString()} · −{cash(e.cost)}</p>)}</details>
 </>)}</section>
}