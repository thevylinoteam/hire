import {shortlist,directory} from './match.mjs';
const uid=()=>globalThis.crypto.randomUUID();
const projects=new Map(),invitations=new Map();
const get=t=>{if(!projects.has(t))throw Error('This sample brief is no longer in memory. Please start a new demo brief.');return projects.get(t)};
const view=(b)=>({brief:b.brief,matches:shortlist(b.brief),sent:b.sent.map(x=>({id:x.id,name:x.name,quote:x.quote})),status:b.status});
export async function demo(action,payload={}){
 if(action==='catalog')return {profiles:directory};
 if(action==='start'){const t=uid(),{service,market,band,timing,goal}=payload.brief;projects.set(t,{brief:{service,market,band,timing,goal},sent:[],status:'unverified'});return {verificationToken:t};}
 if(action==='verify'){const b=get(payload.token);if(b.status!=='unverified')throw Error('This demo link has already been used.');projects.delete(payload.token);const t=uid();b.status='verified';projects.set(t,b);return {...view(b),clientToken:t};}
 if(action==='read')return view(get(payload.token));
 if(action==='send'){const b=get(payload.token);if(b.status!=='verified')throw Error('This demo brief is already shared.');const selected=new Set(payload.developers),match=shortlist(b.brief).filter(d=>selected.has(d.id));if(!match.length||match.length>3||match.length!==selected.size)throw Error('Choose matched developers.');b.sent=match.map(d=>({id:d.id,name:d.name,token:uid(),quote:null}));for(const row of b.sent)invitations.set(row.token,row);b.status='sent';return {...view(b),invitations:b.sent.map(({id,name,token})=>({id,name,token}))};}
 if(action==='quote'){const row=invitations.get(payload.token);if(!row||row.quote)throw Error('This sample reply has already been sent or has expired.');row.quote=payload.quote;return {saved:true};}
 throw Error('Invalid demo step.');
}
