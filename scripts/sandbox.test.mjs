import {test} from 'node:test';
import assert from 'node:assert/strict';
import {request} from '../api-gateway/src/main/resources/static/request.js';
import {createSandbox} from '../public-demo/sandbox.js';
import story from '../public-demo/story.cjs';

test('recorded requests still produce the narrated fills, holds and closing balance', async () => {
  const {session,send} = createSandbox();
  const results = {};
  for (const [i,{command,id}] of story.shots.entries()) {
    if (!/^(GET|POST|curl) /.test(command)) continue;
    const {url,options} = request(command,'https://tradestream.nick-efe-oni.dev',session);
    const response = send(url,options);
    const data = results[id] = await response.json();
    if (url.pathname === '/api/orders' && response.status === 202) session.orderId = data.id;
    const output = response.status+' '+response.statusText+' '+JSON.stringify(data,null,2);
    assert(output.includes(story.shots[i+1].match),id+': '+output);
  }
  assert.deepEqual(results.ledger.content.map(t=>[t.side,t.price]),[['SELL',99],['BUY',101]]);
  assert.equal(results.ioc.status,'CANCELED');
  assert.equal(results.partial.remainingQuantity,1);
  assert.deepEqual(results.final.slice(0,2),[
    {asset:'USD',available:9988,reserved:0},{asset:'AAPL',available:10,reserved:0}
  ]);
});

function client() {
  const {session,send} = createSandbox();
  return async (line,status=200,key) => {
    const {url,options} = request(line,'https://tradestream.nick-efe-oni.dev',session);
    if (key) options.headers.set('Idempotency-Key',key);
    const result = send(url,options);
    assert.equal(result.status,status);
    const body = await result.json();
    if (url.pathname === '/api/orders' && status === 202) session.orderId = body.id;
    return body;
  };
}

const order = changes => 'POST /api/orders ' + JSON.stringify({
  userId:'$USER_ID',ticker:'AAPL',side:'BUY',type:'LIMIT',price:101,quantity:1,timeInForce:'GTC',...changes
});
const wallet = 'GET /api/orders/balances';

test('tour fills once, retry does not change cash, sessions are isolated', async () => {
  const run = client();
  const first = await run(order(),202,'key');
  assert.equal(first.status,'FILLED');
  assert.deepEqual(await run(order(),202,'key'),first);
  await run(order({quantity:2}),409,'key');
  assert.equal((await run(wallet))[0].available,9899);
  assert.equal((await run('GET /api/portfolio/$USER_ID/positions/AAPL')).quantity,11);
  assert.equal((await run('GET /api/transactions/$USER_ID')).content.length,1);
  assert.equal((await client()(wallet))[0].available,10000);
});

test('resting orders reserve cash or inventory until cancelled', async () => {
  const run = client();
  assert.equal((await run(order({price:90}),202)).status,'NEW');
  assert.equal((await run(wallet))[0].reserved,90);
  await run('POST /api/orders/$ORDER_ID/cancel',202);
  assert.equal((await run(wallet))[0].reserved,0);
  await run('POST /api/orders/$ORDER_ID/cancel',409);
  await run(order({side:'SELL',price:110,quantity:10}),202);
  await run(order({side:'SELL',price:99}),409);
  assert.equal((await run(wallet))[1].available,0);
});

test('policy, price, quantity, account and credential boundaries', async () => {
  const run = client();
  await run('curl /api/orders',401);
  await run('POST /api/auth/login {}',403);
  await run(order({userId:'different'}),403);
  for (const invalid of [{price:0.001},{price:'90'},{quantity:-1},{ticker:'NOPE'},{type:'MARKET'}])
    await run(order(invalid),400);
  assert.equal((await run(order({quantity:6,timeInForce:'FOK'}),202)).status,'REJECTED');
  assert.equal((await run(wallet))[0].available,10000);
  const partial = await run(order({quantity:6,timeInForce:'IOC'}),202);
  assert.equal(partial.filledQuantity,5);
  assert.equal(partial.status,'CANCELED');
  assert.equal((await run(wallet))[0].reserved,0);
});
