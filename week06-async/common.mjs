import amqp from 'amqplib';
import {createClient} from 'redis';
export const log=(event,details={})=>console.log(JSON.stringify({timestamp:new Date().toISOString(),event,...details}));
export async function connect(){
 const store=createClient({url:process.env.REDIS_URL}); store.on('error',e=>log('redis_error',{error:e.message})); await store.connect();
 const conn=await amqp.connect(process.env.AMQP_URL); conn.on('error',e=>log('broker_error',{error:e.message})); conn.on('close',()=>process.exit(1));
 const channel=await conn.createConfirmChannel();
 await channel.assertExchange('failed','direct',{durable:true});
 await channel.assertQueue('reports.dead',{durable:true}); await channel.bindQueue('reports.dead','failed','reports');
 await channel.assertQueue('reports',{durable:true,arguments:{'x-dead-letter-exchange':'failed','x-dead-letter-routing-key':'reports'}});
 return {store,conn,channel};
}
export function publish(channel,job){return new Promise((resolve,reject)=>channel.sendToQueue('reports',Buffer.from(JSON.stringify(job)),{persistent:true,messageId:job.id,contentType:'application/json'},err=>err?reject(err):resolve()));}
