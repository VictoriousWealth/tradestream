import {test} from 'node:test';
import assert from 'node:assert/strict';
import {request, recallable, formatBody} from '../api-gateway/src/main/resources/static/request.js';

const origin = 'http://127.0.0.1:18080';
const session = {access_token:'test-only', user_id:'u1', orderId:'order1'};
const parse = line => request(line,origin,session);

test('curl handles quoted JSON, repeated headers and multiline input', () => {
  const cmd = [
    'curl -si -X POST "$BASE/api/orders"',
    '-H "Authorization: Bearer $TOKEN" -H "Idempotency-Key: retry1"',
    `--data-raw '{"userId":"$USER_ID","quantity": 1}'`
  ].join(' ' + String.fromCharCode(92) + '\n');
  const {include, options, url} = parse(cmd);
  assert.equal(url.href,origin+'/api/orders');
  assert.equal(include,true);
  assert.equal(options.method,'POST');
  assert.equal(options.headers.get('Authorization'),'Bearer test-only');
  assert.equal(options.headers.get('Idempotency-Key'),'retry1');
  assert.deepEqual(JSON.parse(options.body),{userId:'u1', quantity:1});
});

test('explicit vs implicit authentication and variables', () => {
  assert.equal(parse('curl /api/orders').options.headers.has('Authorization'),false);
  assert.equal(parse('GET /api/orders').options.headers.get('Authorization'),'Bearer test-only');
  assert.equal(parse('GET /actuator/health').options.headers.has('Authorization'),false);
  assert.equal(parse('POST /api/auth/login {}').options.headers.has('Authorization'),false);
  assert.equal(parse('POST /api/orders/$ORDER_ID/cancel').url.pathname,'/api/orders/order1/cancel');
  assert.equal(parse('GET /api/portfolio/${USER_ID}/summary').url.pathname,'/api/portfolio/u1/summary');
  assert.equal(parse('POST /api/orders {"userId":"$USER_ID", "quantity": 1}').options.body,'{"userId":"u1", "quantity": 1}');
  assert.throws(() => request('GET /api/portfolio/$USER_ID/positions',origin));
});

test('only gateway API and exact health, with no redirects or cookies', () => {
  for (const bad of ['GET //example.org/api/orders','GET /api/../private','GET /actuator/env',
    'curl http://localhost:8080/api/orders','curl -L /api/orders','curl /api/orders | sh',
    'curl /api/orders -H "X-Internal-Token: test"', 'curl -d', 'curl "/api/orders', 'DELETE /api/orders'])
    assert.throws(() => parse(bad),bad);
  assert.equal(parse('GET /api/orders').options.redirect,'error');
  assert.equal(parse('GET /api/orders').options.credentials,'omit');
});

test('sensitive inputs stay out of history and JSON secrets are redacted', () => {
  for (const line of ['login test','POST /api/auth/login {}','curl -H "Authorization: Bearer test" /api/orders',
    'GET /api/orders?password=test','register demo']) assert.equal(recallable(line),false);
  assert.equal(recallable('curl -i /actuator/health'),true);
  assert.equal(recallable('POST /api/orders {"userId":"$USER_ID","ticker":"AAPL","price":90}'),true);
  assert.equal(recallable('POST /api/orders {"password":"private"}'),false);
  assert.equal(parse("POST /api/orders {\"test\":\"it's intact\"}").options.body,"{\"test\":\"it's intact\"}");
  const result = JSON.parse(formatBody('{"access_token":"a","nested":{"refresh_token":"b"},"id":1}'));
  assert.deepEqual(result,{access_token:'[redacted]',nested:{refresh_token:'[redacted]'},id:1});
});
