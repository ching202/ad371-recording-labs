import {connect,log} from './common.mjs';
const {store,channel}=await connect(); await channel.prefetch(1);
await channel.consume('reports',async msg=>{
 if(!msg)return; let job;
 try {
  job=JSON.parse(msg.content.toString());
  if(!job.id||!job.title)throw new Error('Malformed payload');
  const key='job:'+job.id;
  if(await store.hGet(key,'status')==='completed'){channel.ack(msg);log('ACK_duplicate_suppressed',{id:job.id});return;}
  const attempt=await store.hIncrBy(key,'attempts',1);
  if(job.mode==='poison'||attempt>3){await store.hSet(key,{status:'failed',error:'Permanent failure or retry limit'});channel.nack(msg,false,false);log('NACK_to_DLQ',{id:job.id,attempt});return;}
  await store.hSet(key,{status:'processing'});log('processing',{id:job.id,attempt,redelivered:msg.fields.redelivered});
  await new Promise(r=>setTimeout(r,4000));
  if(job.mode==='retry-once'&&attempt===1){await store.hSet(key,{status:'queued'});channel.nack(msg,false,true);log('NACK_requeue',{id:job.id});return;}
  // One Redis script atomically guards the effect and completion marker.
  const applied=await store.eval("if redis.call('HGET',KEYS[1],'status') == 'completed' then return 0 end redis.call('HSET',KEYS[1],'status','completed','result',ARGV[1]); redis.call('INCR','reports_completed'); return 1",{keys:[key],arguments:['Report ready: '+job.title]});
  channel.ack(msg);log('ACK_after_commit',{id:job.id,applied});
 } catch(e){log('worker_error',{id:job?.id,error:e.message}); if(!job?.id)channel.nack(msg,false,false);else {channel.nack(msg,false,true);process.exit(1);}}
},{noAck:false}); log('worker_ready');
