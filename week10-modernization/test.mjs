import test from 'node:test';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const base='http://localhost:8100';
const compose=(...args)=>execFileSync('docker',['compose','-f',fileURLToPath(new URL('./compose.yaml',import.meta.url)),...args],{encoding:'utf8'});
const get=async p=>{const start=performance.now();const r=await fetch(base+p);return {status:r.status,data:await r.json(),ms:performance.now()-start,backend:r.headers.get('x-gateway-backend')};};
const switchTo=async route=>{const r=await fetch(base+'/control/route',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({route})});assert.equal(r.status,200);};
test('routing, live cutover, validation and physical container fault isolation',async()=>{
 await switchTo('modern');for(const p of ['/api/users','/api/orders']){const r=await get(p);assert.equal(r.status,200);assert.equal(r.data.servedBy,'legacy');}
 const modern=await get('/api/inventory');assert.equal(modern.status,200);assert.equal(modern.backend,'modern');
 const samples=[];for(let i=0;i<10;i++)samples.push((await get('/api/inventory')).ms);
 await switchTo('legacy');const legacy=await get('/api/inventory');assert.equal(legacy.status,200);assert.equal(legacy.data.servedBy,'legacy');assert.deepEqual(legacy.data.items,modern.data.items);
 await switchTo('modern');assert.equal((await get('/api/inventory')).data.servedBy,'modern');
 assert.equal((await get('/api/inventory?sku=bad!')).status,400);assert.equal((await get('/api/orders-extra')).status,404);
 let invalid=await fetch(base+'/control/route',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({route:'invalid'})});assert.equal(invalid.status,400);
 try {compose('stop','legacy');const fail=await get('/api/users');assert.equal(fail.status,502);assert.equal(fail.data.error,'Upstream unavailable');assert.ok(fail.ms<2000);const ordersFail=await get('/api/orders');assert.equal(ordersFail.status,502);assert.equal(ordersFail.data.backend,'legacy');assert.ok(ordersFail.ms<2000);for(let i=0;i<10;i++){const r=await get('/api/inventory');assert.equal(r.status,200);assert.equal(r.data.servedBy,'modern');}console.log('Legacy stopped: users/orders=502; inventory=200 for 10/10 requests; no legacy dependency. Normal inventory samples (ms):',samples.map(v=>v.toFixed(1)).join(', '));}
 finally {compose('start','legacy');}
 for(let i=0;i<20;i++){if((await get('/api/users')).status===200)return;await new Promise(r=>setTimeout(r,200));}assert.fail('Legacy failed to recover');
});

