// all the scripts of the studio share one scope: a name that two of them declare at the top is a bug that may stay silent (the later function wins)
const fs=require('fs'),path=require('path'),D=path.join(__dirname,'../../../app/src/main/assets/studio/');
const acorn=(()=>{for(const p of ['acorn','/opt/node-tools/node_modules/acorn'])try{return require(p)}catch(e){}})();if(!acorn){console.log('FAIL no acorn to read the scripts with');process.exit(1)}
const files=[...new Set([...fs.readFileSync(D+'index.html','utf8').matchAll(/<script src="([\w/]+\.js)"/g)].map(m=>m[1]))],seen={};let bad=0,n=0;
for(const f of files){const add=k=>{n++;if(seen[k]&&seen[k]!==f){bad++;console.log('BAD',k,'is in',seen[k],'and in',f)}seen[k]=f},pat=p=>!p?0:p.type==='Identifier'?add(p.name):p.type==='ArrayPattern'?p.elements.forEach(pat):p.type==='ObjectPattern'?p.properties.forEach(q=>pat(q.value||q.argument)):p.type==='AssignmentPattern'?pat(p.left):p.type==='RestElement'?pat(p.argument):0;
 for(const t of acorn.parse(fs.readFileSync(D+f,'utf8'),{ecmaVersion:'latest'}).body)if(t.type==='VariableDeclaration')t.declarations.forEach(d=>pat(d.id));else if(t.id)add(t.id.name)}
console.log(bad?bad+' names twice':`ok  ${n} names in ${files.length} scripts, each once`);process.exit(bad?1:0);
