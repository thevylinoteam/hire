'use client';
import {useState} from 'react';
function safe(s){
 try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}
}
export default function Browse({rows,placements}){
 const [q,search]=useState(''),[service,choose]=useState(''),[market,setMarket]=useState('');
 const sponsored=service&&['India','United States'].includes(market)&&!q.trim()?placements[market==='India'?0:1].filter(x=>x.service===service&&rows.some(r=>r.listing===x.listing)):[];
 const filtered=rows.filter(({details:d})=>(!service||d[3]===service)&&(!market||d[4]===(market==='United States'?'International':market)||d[4]==='India and international')&&d.slice(0,4).join(' ').toLowerCase().includes(q.trim().toLowerCase()));
 return <>
 <div className="filters"><label>Search<input type="search" placeholder="Name or location" value={q} onChange={e=>search(e.target.value)}/></label>
 <label>Service<select value={service} onChange={e=>choose(e.target.value)}><option value="">All services</option>{['WordPress','Shopify','Custom development','SEO','Digital marketing'].map(s=><option key={s}>{s}</option>)}</select></label>
 <label>Market<select value={market} onChange={e=>setMarket(e.target.value)}><option value="">All markets</option><option>India</option><option>United States</option><option>International</option></select></label></div>
 {sponsored.length>0&&<aside><p className="eyebrow ink">SPONSORED · TEST CREDITS</p>{sponsored.map(x=><div key={x.listing}><strong>#{x.slot}</strong><a href={'#provider-'+x.listing}>{rows.find(r=>r.listing===x.listing).details[0]} →</a></div>)}<p>All matching providers</p></aside>}
 <p role="status">{filtered.length} {filtered.length===1?'provider':'providers'}</p>
 {!filtered.length&&<article className="reviewItem"><h3>{rows.length?'No matching providers':'Applications are open'}</h3>
 <p>{rows.length?'Try another location or service.':'Profiles appear here once the team approves them and the provider agrees to publish.'}</p>
 <div>{rows.length>0&&<button className="btn" onClick={()=>{choose('');setMarket('');search('')}}>Clear filters</button>}<a className="btn" href="/account">Apply to be listed →</a><a href="mailto:contact@vylino.com?subject=Project%20enquiry">Email a project brief</a></div></article>}
 {filtered.map(({listing,details:d})=><article className="reviewItem" id={'provider-'+listing} key={listing}>
 <p>{d[1]} · {d[2]}</p><h3>{d[0]}</h3>
 <p>{d[3]} · {d[4]} · From {d[5]}</p>
 <details><summary>View profile</summary><p>{d[8]}</p>
 <div>{d.slice(6,8).map((s,i)=>safe(s)&&<a key={i} href={safe(s)} target="_blank" rel="noopener noreferrer nofollow ugc">Project {i+1} ↗</a>)}</div>
 <a className="btn" href={'mailto:contact@vylino.com?subject=Provider%20enquiry%20'+listing}>Request an introduction</a></details></article>)}
 </>
}