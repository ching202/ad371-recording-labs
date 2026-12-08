import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';
const cwd=process.cwd(),key='qa'+Date.now(),rows=[];
for(let i=0;i<4;i++){const start=performance.now(),r=await fetch('http://localhost:8070/api/data/'+key);await r.text();rows.push({status:r.status,cache:r.headers.get('x-cache'),replica:r.headers.get('x-replica'),milliseconds:performance.now()-start});}
assert.equal(rows[0].cache,'MISS');assert(rows.slice(1).every(x=>x.cache==='HIT'));assert(new Set(rows.map(x=>x.replica)).size>1);
const ttl=()=>Number(execFileSync('docker',['compose','exec','-T','redis','redis-cli','TTL','data:'+key],{cwd,encoding:'utf8'}));const first=ttl();await new Promise(r=>setTimeout(r,2100));const second=ttl();assert(first>0&&second<first);
await fs.mkdir(cwd+'/evidence',{recursive:true});await fs.writeFile(cwd+'/evidence/cache-results.json',JSON.stringify({testedAt:new Date().toISOString(),rows,ttl:[first,second]},null,2));console.log(JSON.stringify({rows,ttl:[first,second]}));
