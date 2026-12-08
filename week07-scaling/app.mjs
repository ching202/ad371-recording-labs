import express from 'express';import {createClient} from 'redis';import os from 'node:os';
const redis=createClient({url:process.env.REDIS_URL});redis.on('error',e=>console.error(JSON.stringify({error:e.message})));await redis.connect();const app=express();
app.get('/health',(req,res)=>res.json({replica:os.hostname()}));
app.get('/api/data/:id',async(req,res)=>{if(!/^[a-zA-Z0-9_-]{1,40}$/.test(req.params.id))return res.status(400).json({error:'Invalid identifier'});let value;const key='data:'+req.params.id;try{value=await redis.get(key);}catch{};res.set('X-Replica',os.hostname());if(value)return res.set('X-Cache','HIT').json(JSON.parse(value));await new Promise(r=>setTimeout(r,500));value={id:req.params.id,value:'Campus report '+req.params.id};try{await redis.set(key,JSON.stringify(value),{EX:60});}catch{}res.set('X-Cache','MISS').json(value);});
app.get('/api/compute',(req,res)=>{const end=performance.now()+40;let n=0;while(performance.now()<end)n++;res.json({replica:os.hostname(),iterations:n});});
app.listen(3000);
