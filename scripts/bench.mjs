import {login, request, post, terminal} from './client.mjs';
import {performance} from 'node:perf_hooks';

const user = await login();
const maker = await login();
const order = {userId: user.user_id, ticker:'GOOG', side:'BUY', quantity:1,
  type:'LIMIT', timeInForce:'IOC', price:100};
await post(maker, {...order,userId:maker.user_id,side:'SELL',timeInForce:'GTC'});
await terminal(await post(user, order), user, 'FILLED');
const {eventually} = await import('./client.mjs');
await eventually('/market-data/candles/GOOG',user,list => list.length > 0);
async function measure(name,count,concurrency,operation) {
  if (![count,concurrency].every(n => Number.isInteger(n) && n>0) || concurrency>32 || count>5000)
    throw Error('Set count 1..5000, concurrency 1..32');
  let index=0;
  const times=[];
  const start=performance.now();
  await Promise.all(Array.from({length:concurrency}, async () => {
    while (index++ < count) {
      const t=performance.now();
      await operation();
      times.push(performance.now()-t);
    }
  }));
  const seconds=(performance.now()-start)/1000;
  times.sort((a,b)=>a-b);
  const percentile = p => times[Math.ceil(times.length*p)-1].toFixed(2);
  console.log({name,completed:times.length,seconds,rps:times.length/seconds,p50ms:percentile(.5),p95ms:percentile(.95)});
}
await measure('accepted orders',Number(process.env.N_WRITE||30),Number(process.env.C_WRITE||3),
  () => post(user,{...order,quantity:0.001,price:0.01}));
await measure('latest candle',Number(process.env.N_READ||60),Number(process.env.C_READ||4),
  () => request('/market-data/candles/GOOG/latest',user));
for (const u of [user,maker]) await request('/auth/logout',u,{},204);
