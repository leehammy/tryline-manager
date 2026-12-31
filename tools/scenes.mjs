export const ready=()=>document.readyState==='complete';
const go=v=>async p=>{if(!new URL(p.url()).searchParams.has('debug'))await p.goto(new URL('?debug=1',p.url()).href);await p.evaluate(v=>window.__game.force(v),v)};
export const scenes=Object.fromEntries(['home','setup','office','squad','player','tactics','fixtures','market','finance','manager','report','settings'].map(v=>[v,go(v)]));
export const screens=Object.entries(scenes).map(([name,go])=>({name,go}));
