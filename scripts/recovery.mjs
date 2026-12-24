import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {setTimeout as pause} from 'node:timers/promises';
import {login, request, post, money, terminal, eventually} from './client.mjs';

const project = process.env.COMPOSE_PROJECT_NAME || 'tradestream-v2';
if (!/^tradestream-(v2|test[-a-z0-9]*)$/.test(project))
  throw Error('Only run recovery against an isolated TradeStream test project');
function stack(args, input) {
  return execFileSync('bash', ['scripts/stack.sh', ...args],
    {input, encoding:'utf8', timeout:270000, stdio:['pipe','pipe','pipe']}).trim();
}
function produce(topic, key, value) {
  stack(['exec','-T','redpanda','rpk','topic','produce',topic,'-k',key],JSON.stringify(value)+'\n');
}
async function caughtUp(group) {
  for (let n=0;n<30;n++) {
    const status = stack(['exec','-T','redpanda','rpk','group','describe',group]);
    if (/TOTAL-LAG\s+0\b/.test(status) && /STABLE/i.test(status)) return;
    await pause(1000);
  }
  assert.fail('Consumer lag: '+group);
}
console.log('Creating isolated recovery accounts');
const a = await login();
const b = await login();
const ticker = 'AMZN';
const order = {userId:a.user_id, ticker, quantity:2, side:'SELL', type:'LIMIT', timeInForce:'GTC', price:105};
const ask = await post(a,order);
await eventually('/quotes/'+ticker,b,v => v.some(l=>l.price===105 && l.quantity===2));
console.log('Restarting engine with resting order',ask.id);
stack(['restart','matching-engine']);
stack(['up','-d','--no-deps','--wait','--wait-timeout','240','matching-engine']);
await eventually('/quotes/'+ticker,b,v => v.some(l=>l.price===105 && l.quantity===2));
const marker = randomUUID();
produce('order.commands.v2',ticker,{orderId:marker,side:'BAD',ticker});
const bid = await post(b,{...order,userId:b.user_id,side:'BUY',timeInForce:'FOK'});
await terminal(bid,b,'FILLED');
await terminal(ask,a,'FILLED');
const quarantine = stack(['exec','-T','redpanda','rpk','topic','consume','order.commands.v2.DLT','-o','-1','-n','1','-f','%v']);
assert.equal(JSON.parse(Buffer.from(JSON.parse(quarantine).data,'base64').toString()).orderId,marker);
console.log('PASS engine restart, malformed command quarantine, FOK fill');

const txPath = '/transactions/'+a.user_id;
const ledger = await eventually(txPath,a,p=>p.content.length===1);
const tx = ledger.content[0];
const position = '/portfolio/'+a.user_id+'/positions/'+ticker;
await eventually(position,a,p=>p.quantity===8 && p.realizedPnl===10);
const candles = '/market-data/candles/'+ticker+'?interval=1d';
const before = await eventually(candles,a,p=>p[0]?.close===105);
const fill = {ticker,tradeId:tx.tradeId,buyOrderId:bid.id,sellOrderId:ask.id,
  quantity:2,price:105,timestamp:tx.executedAt};
produce('order.commands.v2',ticker,{...order,command:'PLACE',orderId:ask.id,timestamp:ask.createdAt});
produce('execution.result.v2',ticker,fill);
produce('trade.settled.v2',ticker,{...fill,buyerUserId:b.user_id,sellerUserId:a.user_id});
produce('transaction.recorded.v2',a.user_id+':'+ticker,{...tx,eventId:tx.id,version:1});
for (const group of ['matching-engine','orders-exec-consumer','txproc-journal','portfolio-svc','md-consumer','portfolio-marks'])
  await caughtUp(group);
assert.deepEqual(await request('/quotes/'+ticker,b),[]);
assert.equal((await money(a)).USD.available,10210);
assert.equal((await money(b)).USD.available,9790);
assert.equal((await request(txPath,a)).content.length,1);
assert.equal((await request(position,a)).quantity,8);
assert.deepEqual(await request(candles,a),before);
for (const db of ['matching','orders','transaction']) {
  const count = stack(['exec','-T',db+'_postgres','psql','-U',db+'user','-d',db+'db','-Atc','select count(*) from outbox']);
  assert.equal(count,'0',db+' outbox');
}
for (const u of [a,b]) await request('/auth/logout',u,{},204);
console.log('PASS duplicate command, fill, settlement and journal events, zero lag and drained queues');
console.log('Checking gateway fallback with the journal temporarily stopped');
const reader = await login();
try {
  stack(['stop','-t','10','transaction-processor']);
  const fallback = await request('/transactions/'+reader.user_id,reader,undefined,503);
  assert.equal(fallback.status,'degraded');
} finally {
  stack(['up','-d','--no-deps','--wait','--wait-timeout','240','transaction-processor']);
}
await request('/transactions/'+reader.user_id,reader);
await request('/auth/logout',reader,{},204);
console.log('PASS gateway 503 fallback and journal restart');
