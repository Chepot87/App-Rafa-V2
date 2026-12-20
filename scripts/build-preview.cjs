// Build the fictional-data preview exclusively from committed Git objects.
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const ROOT=path.join(__dirname,'..');
const git=(args)=>execFileSync('git',args,{cwd:ROOT,maxBuffer:16*1024*1024});
const sha256=b=>createHash('sha256').update(b).digest('hex');
const SECURITY_HEADERS={"Content-Security-Policy":"default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'none'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'none'","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY","Permissions-Policy":"camera=(), microphone=(), geolocation=(), payment=()"};
// The portal has one inline module. Bind it to the exact committed source.
// HTML parsers normalize line endings before checking an inline script hash.
function portalHeaders(html) {
  const parts=String(html).split('<script type="module">');
  if (parts.length!==2 || !parts[1].includes('</script>')) throw Error('Expected a single portal module');
  const source=parts[1].split('</script>')[0].replace(/\r\n?/g,'\n');
  const hash=createHash('sha256').update(source).digest('base64');
  const key='Content-Security-Policy';
  return {...SECURITY_HEADERS,[key]:SECURITY_HEADERS[key].replace(
    "script-src 'self' 'unsafe-inline'", "script-src 'self' 'sha256-"+hash+"'; script-src-attr 'none'")};
}
const ASSETS=[
  'css/style.css',
  'img/actions/build.svg','img/actions/kick.svg','img/actions/paint.svg','img/actions/read.svg','img/actions/wash.svg','img/actions/water.svg',
  'img/categories/cuerpo/cabeza-display.webp','img/categories/lugares/cine-fixed.webp','img/categories/lugares/parque.webp','img/categories/lugares/restaurante.webp',
  'js/actions.js','js/app.js','js/data.js','js/i18n.js','js/locales/en.js','js/locales/pt.js',
  'modular/guide.css','modular/core/guide.mjs','modular/core/activities-guide.mjs',
  'modular/activities-bridge.js','modular/activities.css','modular/activities.html',
  'modular/content/catalog-alpha.mjs','modular/content/catalog.mjs','modular/content/v1-catalog.mjs',
  ...['animales-vaca','horse','animales-cerdo','sheep','hen','lion','elephant','zebra','giraffe','tiger',
      'fish','dolphin','octopus','sea-turtle','crab'].map(id=>'modular/content/animals/'+id+'.webp'),
  'modular/core/activity-runtime.mjs','modular/core/event-log.mjs','modular/core/i18n.mjs','modular/core/persistence.mjs','modular/core/speech.mjs','modular/core/session-report.mjs',
  'modular/index.html','modular/original-xlsx.js','modular/practice-journal.js'
];
function build(ref='HEAD',branch=process.env.GITHUB_HEAD_REF||process.env.GITHUB_REF_NAME||git(['branch','--show-current']).toString().trim()||'detached'){
  const commit=git(['rev-parse','--verify',ref+'^{commit}']).toString().trim();
  const files={};const hashes={};
  for(const name of ASSETS){
    const bytes=git(['cat-file','blob',commit+':'+name]);
    files['/'+name]=bytes.toString('base64');hashes['/'+name]={sha256:sha256(bytes),bytes:bytes.length};
  }
  const manifest={schema:1,commit,branch,commitDate:git(['show','-s','--format=%cI',commit]).toString().trim(),environment:'fictional-data-preview',files:hashes};
  files['/version.json']=Buffer.from(JSON.stringify(manifest,null,2)+'\n').toString('base64');
  const shell=portalHeaders(Buffer.from(files['/modular/index.html'],'base64'));
  const worker='const files='+JSON.stringify(files)+';\nconst commit='+JSON.stringify(commit)+';\n'+
    'const MIME={html:"text/html; charset=utf-8",js:"text/javascript; charset=utf-8",mjs:"text/javascript; charset=utf-8",css:"text/css; charset=utf-8",svg:"image/svg+xml",webp:"image/webp",json:"application/json; charset=utf-8"};\n'+
    'export default {async fetch(request){const url=new URL(request.url);const headers={...(url.pathname==="/modular/index.html"?'+JSON.stringify(shell)+':'+JSON.stringify(SECURITY_HEADERS)+'),"X-Robots-Tag":"noindex, nofollow","X-Talk-Play-Commit":commit,"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};if(!["GET","HEAD"].includes(request.method))return new Response(null,{status:405,headers:{...headers,Allow:"GET, HEAD"}});let p=url.pathname;if(p==="/"||p==="/index.html"||p==="/modular"||p==="/modular/"){headers.Location="/modular/index.html"+url.search;return new Response(null,{status:302,headers});}if(!Object.hasOwn(files,p))return new Response("Not found",{status:404,headers});headers["Content-Type"]=MIME[p.split(".").pop()]||"application/octet-stream";const bytes=Uint8Array.from(atob(files[p]),c=>c.charCodeAt(0));return new Response(request.method==="HEAD"?null:bytes,{headers});}};\n';
  return {manifest,worker};
}
if(require.main===module){
  const output=process.argv[2];
  if(!output)throw Error('Usage: node scripts/build-preview.cjs <output-directory> [ref] [branch]');
  const {manifest,worker}=build(process.argv[3],process.argv[4]);
  fs.mkdirSync(output,{recursive:true});
  fs.writeFileSync(path.join(output,'worker.mjs'),worker);
  fs.writeFileSync(path.join(output,'version.json'),JSON.stringify(manifest,null,2)+'\n');
  console.log(JSON.stringify({commit:manifest.commit,branch:manifest.branch,assets:Object.keys(manifest.files).length,workerBytes:Buffer.byteLength(worker),workerSha256:sha256(worker),output:path.resolve(output)}));
}
module.exports={build,ASSETS,sha256,SECURITY_HEADERS,portalHeaders};
