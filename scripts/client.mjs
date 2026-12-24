import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setTimeout as pause } from 'node:timers/promises';

const url = 'http://127.0.0.1:' + (process.env.GATEWAY_PORT || 18080);
export async function request(path, user, data, code = 200, headers = {}) {
  const res = await fetch(url + '/api' + path, {
    redirect: 'error',
    method: data === undefined ? 'GET' : 'POST',
    body: JSON.stringify(data),
    headers: {
      'Content-Type': 'application/json',
      ...(user ? { Authorization: 'Bearer ' + user.access_token } : {}),
      ...headers
    },
    signal: AbortSignal.timeout(30000)
  });
  assert.equal(res.status, code, path + ': expected ' + code + ', got ' + res.status);
  if (res.headers.get('content-type')?.includes('application/json')) return res.json();
  return res.text();
}

export async function login() {
  const creds = {username: randomUUID(), password: randomUUID()};
  await request('/users/register', null, creds);
  return request('/auth/login', null, creds);
}

export async function account() {
  const creds = {username: randomUUID(), password: ' ' + randomUUID() + ' '};
  await request('/users/register', null, creds);
  await request('/users/register', null, creds, 409);
  await request('/auth/login', null, {...creds, password: creds.password.trim()}, 401);
  const original = await request('/auth/login', null, creds);
  await request('/orders', {access_token: original.refresh_token}, undefined, 401);
  const body = {refreshToken: original.refresh_token};
  const user = await request('/auth/refresh', null, body);
  await request('/auth/refresh', null, body, 401);
  await request('/orders', original, undefined, 401);
  assert.equal(user.user_id, original.user_id);
  return user;
}

export async function eventually(path, user, predicate) {
  const end = Date.now() + 60000;
  let value;
  do {
    value = await request(path, user);
    if (predicate(value)) return value;
    await pause(250);
  } while (Date.now() < end);
  assert.fail(path + ' timed out: ' + JSON.stringify(value));
}
export const terminal = (order, user, status) => eventually('/orders/' + order.id, user, o => o.status === status);
export const post = (user, data, code = 202, headers) => request('/orders', user, data, code, headers);
export const money = async user => Object.fromEntries((await request('/orders/balances', user)).map(b => [b.asset,b]));
export const cancel = (order, user, code = 202) => request('/orders/' + order.id + '/cancel', user, {}, code);
