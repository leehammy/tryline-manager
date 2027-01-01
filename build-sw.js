const fs=require('fs'),crypto=require('crypto');
const paths=['index.html','data/roster-pack.js','data/fixtures-2027.js','data/cup-2027.js','data/DATA-LICENSE.md','data/stadium-pack.js','data/STADIUM-DATA-LICENSE.md','engine.js','career-management.js','match-profiles.js','club-finance.js','app.js','save-codec.js','style.css','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','version.json'];
const files=Object.fromEntries(paths.map(p=>[p,crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').slice(0,16)]));
fs.writeFileSync('sw.js', 'const FILES='+JSON.stringify(files)+';\n'+fs.readFileSync('sw.template.js','utf8'));
