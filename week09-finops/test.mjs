import test from 'node:test';import assert from 'node:assert/strict';import {calculate,defaults} from './model.mjs';
test('manual BOM agrees to cent',()=>{const m=calculate();assert.ok(Math.abs(m.total-(680.4768+259.88+115+65.7+135+171+10+115+3.3+22.265+14.6))<1e-8);assert.equal(m.savings,0);});
test('endpoint removes only S3 NAT bytes',()=>{const m=calculate({endpoint:true});assert.equal(m.optimized['NAT hourly (two AZs)'],65.7);assert.equal(m.optimized['NAT processing'],27);assert.equal(m.savings,108);});
test('right sizing keeps redundancy and RDS unchanged',()=>{const m=calculate({rightsizing:true});assert.equal(m.optimized['RDS Multi-AZ compute'],259.88);assert.ok(Math.abs(m.savings-340.2384)<1e-8);});
test('all 16 combinations reconcile and remain finite',()=>{for(let b=0;b<16;b++){const m=calculate({rightsizing:!!(b&1),endpoint:!!(b&2),locality:!!(b&4),lifecycle:!!(b&8)});assert.ok(Math.abs(m.after+m.savings-m.total)<1e-8);assert.ok(Number.isFinite(m.after)&&m.after>0);}});
test('zero traffic retains fixed spend and avoids division by zero',()=>{const m=calculate({requests:0,users:0,natGB:0,egressGB:0,crossGB:0});assert.equal(m.per10k,null);assert.equal(m.perUser,null);assert.ok(m.after>0);});
test('invalid, negative and huge inputs normalize',()=>{for(const v of [-1,NaN,Infinity,'bad',1e99]){const m=calculate({requests:v,users:v,storageGB:v,natGB:v,egressGB:v,crossGB:v});assert.ok(Number.isFinite(m.after));assert.ok(m.inputs.storageGB<=50000&&m.inputs.storageGB>=0);}});
test('IA includes retrieval and transitions',()=>{const m=calculate({lifecycle:true});assert.equal(m.optimized['IA retrieval and transitions'],.4);assert.ok(m.optimized['S3 requests']>m.baseline['S3 requests']);});

