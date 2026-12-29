// A small client of the app page's own debugging socket: a WebView has no browser target for Playwright to hold.
module.exports=async(port,onError=()=>{})=>{
 let t;for(let i=0;i<180&&!t;i++){t=await fetch(`http://127.0.0.1:${port}/json`).then(r=>r.json()).then(l=>l.find(x=>x.type==='page')).catch(()=>0);if(!t)await new Promise(r=>setTimeout(r,500))}if(!t)throw new Error('the page never opened'); // a slow machine opens it late
 console.log(t.url,t.webSocketDebuggerUrl);
 const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=()=>j(new Error('no socket'))});let n=0;const wait4=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){wait4.get(m.id)(m);wait4.delete(m.id)}else if(m.method==='Runtime.exceptionThrown'){onError();const d=m.params.exceptionDetails;console.log('PAGE ERROR',(d.exception&&d.exception.description||d.text).slice(0,500))}else if(m.method==='Runtime.consoleAPICalled')console.log('page:',m.params.args.map(a=>a.value||a.description).join(' ').slice(0,300))};
 let gone=false;ws.onclose=()=>{gone=true;for(const f of wait4.values())f({error:{message:'the page was closed'}});wait4.clear()}; // an app that was closed answers nothing: say it at once
 const call=(method,params={},ms=150000)=>new Promise((r,j)=>{if(gone)return j(new Error('the page was closed'));const id=++n,k=setTimeout(()=>j(new Error(method+' timed out')),ms);wait4.set(id,m=>{clearTimeout(k);m.error?j(new Error(m.error.message)):r(m.result)});ws.send(JSON.stringify({id,method,params}))});
 await call('Runtime.enable',{},30000);
 return {evaluate:async(f,a)=>{const r=await call('Runtime.evaluate',{expression:`(${f})(${a===undefined?'':JSON.stringify(a)})`,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error((r.exceptionDetails.exception||{}).description||r.exceptionDetails.text);return r.result.value}}};
