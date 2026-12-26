import {mkdir, copyFile, readdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const web = root + '../api-gateway/src/main/resources/static/';
const output = root + 'dist/';
const files = new Map([
  ...['terminal.js','terminal.css','request.js'].map(file => [file,web]),
  ...['index.html','demo.css','demo.js','sandbox.js','walkthrough.mp4','_headers'].map(file => [file,root])
]);
await mkdir(output,{recursive:true});
for (const entry of await readdir(output,{withFileTypes:true})) {
  if (!files.has(entry.name) || !entry.isFile()) throw Error('Unexpected demo asset: ' + entry.name);
}
for (const [file,source] of files) await copyFile(source + file,output + file);
console.log('Built public terminal:', [...files.keys()].join(', '));
