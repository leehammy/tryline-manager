(function(root){
'use strict';
function encode(state){
 const cup=state.players.filter(p=>p.cupOnly),fields=[...new Set(cup.flatMap(p=>Object.keys(p)))].sort(),index=new Map(fields.map((f,i)=>[f,i]));
 const payload=fields.length?{...state,cupPlayerFields:fields,players:state.players.map(p=>p.cupOnly?Object.entries(p).flatMap(([k,v])=>[index.get(k),v]):p)}:state;
 return JSON.stringify(payload,(k,v)=>k==='fact'&&v?{id:v.id,name:v.name,number:v.number,positions:v.positions,nationality:v.nationality,birthDate:v.birthDate,age:v.age,captain:v.captain,goalKicker:v.goalKicker,clubAppearances:v.clubAppearances,reportedClubAppearances:v.reportedClubAppearances,reportedCareerAppearances:v.reportedCareerAppearances,sourcePage:v.sourcePage}:v);
}
function decode(state){
 if(!state.cupPlayerFields)return state;
 const fields=state.cupPlayerFields; if(!Array.isArray(fields)||new Set(fields).size!==fields.length||fields.some(k=>typeof k!=='string'||['__proto__','prototype','constructor'].includes(k)))throw Error('Invalid save fields');
 state.players=state.players.map(row=>{
  if(!Array.isArray(row))return row;if(row.length%2)throw Error('Invalid player');
  const out={};for(let i=0;i<row.length;i+=2){const k=fields[row[i]];if(k==null||Object.hasOwn(out,k))throw Error('Invalid player field');out[k]=row[i+1];}
  if(!out.cupOnly||!Number.isInteger(out.id))throw Error('Invalid cup player');return out;
 });
 delete state.cupPlayerFields;return state;
}
const api={encode,decode};if(typeof module!=='undefined')module.exports=api;root.TrylineSaveCodec=api;
})(typeof globalThis!=='undefined'?globalThis:this);
