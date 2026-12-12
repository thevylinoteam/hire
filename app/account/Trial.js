'use client';
import {useState} from 'react';
export default function Trial({request,token}){
 const [data,set]=useState(null),[region,change]=useState('IN'),[busy,lock]=useState(false),[visitor,visit]=useState(1),[warn,error]=useState('');
 const india=region==='IN', money=n=>new Intl.NumberFormat(india?'en-IN':'en-US',{style:'currency',currency:india?'INR':'USD',minimumFractionDigits:2}).format(n/100);
 const names=['Studio A','Studio B','Studio C','Studio D'];
 async function run(op,fields={},market=region){
 if(busy)return;
 lock(true);error('');
 try{
 const result=await request('/rest/v1/rpc/hire_trial',{region:market,op,...fields},token);
 change(market);set(result);
 }catch{error('Could not update. Check that your bid fits the daily cap and the cap covers today’s spend. Sign in again if your session expired.')}
 finally{lock(false)}
 }
 return <section className="trial">
 <p className="eyebrow ink">PRACTICE ONLY · VIRTUAL CREDITS</p>
 <h2>Ranking simulator</h2>
 <p>Try four fictional campaigns. Only you see these results. No money changes hands and public listings stay in place.</p>
 {warn&&<p role="alert">{warn}</p>}
 {!data?<div><button disabled={busy} className="btn" onClick={()=>run('view')}>Open simulator</button></div>:<>
 <div><button disabled={busy} className="btn" onClick={()=>set(null)}>Close</button>
 <button disabled={busy} className="btn" onClick={()=>{if(window.confirm('Clear this market’s practice visits and reset its four campaigns?'))run('reset')}}>Reset market</button></div>
 <label>Market<select value={region} disabled={busy} onChange={e=>run('view',{},e.target.value)}><option value="IN">India · INR</option><option value="US">United States · USD</option></select></label>
 <p>Daily caps reset at midnight in {india?'India':'New York'}. Each campaign needs room for its full bid. Winners pay the next bid plus {money(india?100:1)}, capped at their bid. The floor is {money(india?1000:50)}.</p>
 <label>Simulated visitor number (1–100)<input type="number" min="1" max="100" value={visitor} onChange={e=>visit(e.target.value)}/></label>
 <p>Use the same number to test duplicate visits. Change it to simulate a new visitor.</p>
 <div className="podium">{[1,2,3].map(n=>{
 const row=data.rows.find(r=>r.rank===n);
 return <article key={n}><small>Sponsored #{n}</small><strong>{row?names[row.bidder-1]:'Available'}</strong>
 {row&&<button disabled={busy||!Number.isInteger(+visitor)||visitor<1||visitor>100} onClick={()=>run('visit',{slot:row.bidder,amount:row.price,visitor_no:+visitor})}>Visit · {money(row.price)}</button>}</article>
 })}</div>
 <p role="status">{busy?'Updating…':data.message}</p>
 {data.rows.map(r=><article key={region+r.bidder} className="reviewItem">
 <h3>{names[r.bidder-1]} · {!r.active?'Paused':r.rank===4?'Waiting':r.rank?'#'+r.rank:'Budget limited'}</h3>
 <p>Balance {money(r.balance)} · Today {money(r.spent)} · {r.clicks} valid visits total</p>
 <form key={r.bid+'-'+r.daily_cap} onSubmit={e=>{e.preventDefault();const v=new FormData(e.currentTarget);run('save',{slot:r.bidder,amount:Math.round(Number(v.get('bid'))*100),ceiling_amount:Math.round(Number(v.get('cap'))*100)})}}>
 <div className="trialFields"><label>Maximum bid<input name="bid" type="number" min={india?10:0.5} step="0.01" max={india?500:20} required defaultValue={r.bid/100}/></label>
 <label>Daily cap<input name="cap" type="number" min={india?10:0.5} step="0.01" max={india?500:20} required defaultValue={r.daily_cap/100}/></label></div>
 <div><button disabled={busy} className="btn">Save bid and cap</button>
 <button type="button" disabled={busy} className="btn" onClick={()=>run('toggle',{slot:r.bidder})}>{r.active?'Pause':'Resume'}</button></div>
 </form></article>)}
 </>}
 </section>
}