import {mkdir, copyFile, readdir, readFile, writeFile} from 'node:fs/promises';
import story from './story.cjs';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const web = root + '../api-gateway/src/main/resources/static/';
const output = root + 'dist/';
const files = new Map([
  ...['terminal.js','terminal.css','request.js'].map(file => [file,web]),
  ...['index.html','demo.css','demo.js','sandbox.js','walkthrough.mp4','walkthrough.vtt','_headers'].map(file => [file,root])
]);
await mkdir(output,{recursive:true});
for (const entry of await readdir(output,{withFileTypes:true})) {
  if (!files.has(entry.name) || !entry.isFile()) throw Error('Unexpected demo asset: ' + entry.name);
}
for (const [file,source] of files) if (file !== 'index.html') await copyFile(source + file,output + file);

// Only ship the public commands and transcript, never the capture tooling.
const html = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const cues = (await readFile(root+'walkthrough.vtt','utf8')).trim().split(/\n\n/).slice(1);
if (cues.length !== story.shots.length) throw Error('Caption count does not match story');
let transcript = '', options = '', chapter;
story.shots.forEach(({purpose,chapter:title,command},i)=>{
  const [,timing,...words] = cues[i].split('\n');
  if (words.join(' ') !== purpose) throw Error('Stale caption '+(i+1));
  if (chapter !== title) {
    const stamp = timing.split(' ')[0];
    const seconds = i ? stamp.split(':').reduce((s,n)=>60*s+Number(n),0) : 0;
    options += `<option value="${seconds}">${stamp.slice(3,8)}  ${html(title)}</option>`;
    transcript += (chapter ? '</ol>' : '')+'<h3>'+html(title)+'</h3><ol>';
    chapter = title;
  }
  transcript += '<li>'+html(purpose)+(command ? '<code>'+html(command)+'</code>' : '')+'</li>';
});
const template = await readFile(root+'index.html','utf8');
await writeFile(output+'index.html',template.replace('<!-- chapters -->',()=>options)
  .replace('<!-- transcript -->',()=>transcript+'</ol>'));
console.log('Built public terminal:', [...files.keys()].join(', '));
