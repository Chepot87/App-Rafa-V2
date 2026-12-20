// Run only the committed fictional-data preview on this computer.
// No files are served from disk. The preview's own allowlist and headers apply.
const http=require('node:http');
const {build}=require('./build-preview.cjs');

async function startPreview(port=4173) {
  const {worker,manifest}=build();
  const {default:preview}=await import('data:text/javascript;base64,'+Buffer.from(worker).toString('base64'));
  const server=http.createServer(async(req,res)=>{
    const origin='http://127.0.0.1:'+server.address().port;
    try {
      if ('http://'+req.headers.host!==origin || !req.url.startsWith('/')) {
        res.writeHead(400);
        return res.end();
      }
      const response=await preview.fetch(new Request(origin+req.url,{method:req.method}));
      const body=Buffer.from(await response.arrayBuffer());
      res.writeHead(response.status,Object.fromEntries(response.headers));
      res.end(body);
    } catch {
      res.writeHead(500);
      res.end();
    }
  });
  await new Promise((resolve,reject)=>{
    server.once('error',reject);
    server.listen(port,'127.0.0.1',resolve);
  });
  return {server,manifest};
}

if(require.main===module) {
  startPreview().then(({server,manifest})=>{
    console.log('Talk and Play · '+manifest.commit.slice(0,7)+' · '+manifest.environment);
    console.log('http://127.0.0.1:'+server.address().port+'/  (Ctrl+C)');
  }).catch(error=>{console.error(error.message);process.exitCode=1});
}
module.exports={startPreview};
