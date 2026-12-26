import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../public-demo/video.mjs';

const env = {ASSETS:{fetch(request) {
  assert.equal(request.headers.has('Range'),false);
  return new Response(request.method === 'HEAD' ? null : '0123456789',{
    headers:{'Content-Type':'video/mp4','Content-Length':'10','ETag':'"v1"'}
  });
}}};
const video = (headers = {},method = 'GET') =>
  worker.fetch(new Request('https://example.org/walkthrough.mp4',{headers,method}),env);

test('video probes, seek, suffix and clipped ranges return only the requested bytes',async () => {
  for (const [range,interval,body] of [
    ['0-1','0-1','01'],['7-','7-9','789'],['-2','8-9','89'],['6-15','6-9','6789']
  ]) {
    const response = await video({Range:'bytes='+range});
    assert.equal(response.status,206);
    assert.equal(response.headers.get('Content-Range'),'bytes '+interval+'/10');
    assert.equal(response.headers.get('Content-Length'),String(body.length));
    assert.equal(response.headers.get('Content-Type'),'video/mp4');
    assert.equal(await response.text(),body);
  }
});

test('video handles HEAD, full downloads, stale validators and unsatisfiable ranges',async () => {
  const head = await video({},'HEAD');
  assert.equal(head.headers.get('Accept-Ranges'),'bytes');
  assert.equal(head.body,null);
  assert.equal(await (await video()).text(),'0123456789');
  assert.equal((await video({Range:'bytes=0-1','If-Range':'"old"'})).status,200);
  const invalid = await video({Range:'bytes=10-'});
  assert.equal(invalid.status,416);
  assert.equal(invalid.headers.get('Content-Range'),'bytes */10');
});
