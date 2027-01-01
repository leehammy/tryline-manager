(function(root){
'use strict';
const roles=[['assistant','Assistant coach'],['coach','Skills coach'],['physio','Physio'],['scout1','League scout 1'],['scout2','League scout 2'],['scout3','League scout 3'],['scoutEuro','European scout'],['scoutWorld','World scout']];
const names=['A. Morton','B. Green','C. Hall','D. Wilson','E. Briggs','F. Ward','G. Hayes','H. Mason','I. Dixon','J. Hunt','K. Shaw','L. Ford','M. Brooks','N. James','O. Banks','P. Cook','R. West','S. Cooper','T. Ellis','W. Wright'];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function person(t,role,i,serial=0){const skill=serial===0?12:clamp(13+((t.id*5+i*3+serial*7)%8),1,20);const cost=Math.round((role.startsWith('scout')?240:480)+(skill-12)*85);return {id:t.id+'-'+role+'-'+serial,role,name:names[(t.id*3+i*7+serial*11)%names.length],skill,wage:cost,serial};}
function ensure(s){for(const t of s.teams){if(t.cupOnly||t.staff)continue;t.staff=roles.map(([role],i)=>person(t,role,i));t.staffSerial=1;}}
function skill(s,id,role){return s.teams[id]?.staff?.find(x=>x.role===role)?.skill??(s.teams[id]?.cupOnly?12:8);}
function candidates(s,role){const t=s.teams[s.team],i=roles.findIndex(x=>x[0]===role);if(i<0||!t)return [];return [1,2,3].map(n=>person(t,role,i,(t.staffSerial??1)*3+n));}
function scope(s,p,role){if(role==='scoutWorld')return true;if(role==='scoutEuro')return p.club<0||!s.teams[p.club]?.cupOnly;return p.club>=0&&!/Catalans|Toulouse|Perpignan/.test(s.teams[p.club]?.name??'')||p.club<0;}
function pickScout(s,p,selected){const t=s.teams[s.team];return t.staff.filter(x=>x.role.startsWith('scout')&&(!selected||x.role===selected)&&scope(s,p,x.role)&&!s.scouting.some(y=>y.staffId===x.id)).sort((a,b)=>b.skill-a.skill)[0]??null;}
function wages(t){return (t.staff??[]).reduce((n,x)=>n+x.wage,0);}
function logTransfer(s,p,from,to,fee,kind,extra={}){s.transferHistory??=[];s.transferHistory.unshift({id:p.id,name:p.name,season:s.season,day:s.calendar?.day??null,week:s.week,from,to,fee,kind,...extra});s.transferHistory=s.transferHistory.slice(0,600);}
function resetContract(p,season){p.contractStart=season;p.winBonus=0;p.tryBonus=0;p.goalBonus=0;p.trophyRise=0;p.bigClubRelease=false;p.freeExpiry=false;}
const api={roles,ensure,skill,candidates,pickScout,wages,logTransfer,resetContract};
if(typeof module!=='undefined')module.exports=api;root.TrylineManagement=api;
})(typeof globalThis!=='undefined'?globalThis:this);
