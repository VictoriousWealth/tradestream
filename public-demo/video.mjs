// Some mobile players probe bytes 0-1 before loading an MP4.
export default {
  async fetch(request,env) {
    if (new URL(request.url).pathname !== '/walkthrough.mp4' ||
        !['GET','HEAD'].includes(request.method)) return env.ASSETS.fetch(request);
    const full = new Request(request);
    full.headers.delete('Range');
    const asset = await env.ASSETS.fetch(full);
    if (asset.status !== 200) return asset;
    const headers = new Headers(asset.headers);
    headers.set('Accept-Ranges','bytes');
    const range = request.headers.get('Range')?.match(/^bytes=(\d*)-(\d*)$/i);
    const validator = request.headers.get('If-Range');
    if (request.method === 'HEAD' || !range || !(range[1] || range[2]) ||
        (validator && validator !== headers.get('ETag'))) {
      return new Response(asset.body,{headers});
    }
    // Only this small, bundled recording is buffered, never arbitrary URLs.
    const bytes = await asset.arrayBuffer();
    const size = bytes.byteLength;
    const start = range[1] ? Number(range[1]) : Math.max(0,size-Number(range[2]));
    const end = range[1] && range[2] ? Math.min(size-1,Number(range[2])) : size-1;
    if (start > end) {
      headers.set('Content-Range','bytes */'+size);
      headers.delete('Content-Length');
      return new Response(null,{status:416,headers});
    }
    headers.set('Content-Range',`bytes ${start}-${end}/${size}`);
    headers.set('Content-Length',String(end-start+1));
    return new Response(bytes.slice(start,end+1),{status:206,headers});
  }
};
