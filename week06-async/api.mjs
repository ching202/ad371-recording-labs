import express from 'express';
import {randomUUID} from 'node:crypto';
import {connect,publish,log} from './common.mjs';
const {store,channel}=await connect(); const app=express(); app.use(express.json({limit:'4kb'})); app.use(express.static('public'));
app.post('/api/jobs',async(req,res)=>{
 const {title,mode='normal'}=req.body??{};
 if(typeof title!=='string'||!title.trim()||title.length>80||!['normal','retry-once','poison'].includes(mode))return res.status(400).json({error:'title must be 1–80 characters; mode normal, retry-once, or poison'});
 const id=randomUUID(),job={id,title:title.trim(),mode};
 await store.hSet('job:'+id,{...job,status:'queued',attempts:'0'});
 try {await publish(channel,job);log('publish_confirmed',{id});res.status(202).location('/api/jobs/'+id).json({id,status:'queued'});}
 catch(e){await store.hSet('job:'+id,{status:'publish_unknown'});res.status(503).json({id,error:'Publish not confirmed; consult status before retrying'});}
});
app.get('/api/jobs/:id',async(req,res)=>{const job=await store.hGetAll('job:'+req.params.id);if(!job.id)return res.status(404).json({error:'Unknown job'});res.json(job);});
app.get('/health',async(req,res)=>{await store.ping();res.json({status:'up'});});
app.use((err,req,res,next)=>{log('api_error',{error:err.message});res.status(500).json({error:'Request failed'});});
app.listen(3000,()=>log('api_listening',{port:3000}));
