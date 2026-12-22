// usage: node drive.js jobs.json   (jobs: [{out, ...renderModel opts}])
const {chromium} = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = __dirname;
const MIME = {'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary','.png':'image/png','.json':'application/json'};
const srv = http.createServer((q,s)=>{
  const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if(!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()){ s.writeHead(404); return s.end(); }
  s.writeHead(200, {'content-type': MIME[path.extname(p)]||'application/octet-stream'}); fs.createReadStream(p).pipe(s);
});
(async()=>{
  await new Promise(r=>srv.listen(0,r));
  const port = srv.address().port;
  const jobs = JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
  const browser = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page = await browser.newPage();
  page.on('console', m=>{ if(m.type()==='error') console.error('page:', m.text()); });
  page.on('pageerror', e=>console.error('pageerror:', e.message));
  await page.goto(`http://127.0.0.1:${port}/render.html`);
  await page.waitForFunction(()=>window.ready===true, null, {timeout:30000});
  for(const j of jobs){
    if(j.probe){ console.log(j.url, j.probe, JSON.stringify(await page.evaluate(([u,b])=>window.handProbe(u,b), [j.url,j.probe]))); continue; }
    if(j.inspect){ console.log(j.url, JSON.stringify(await page.evaluate(u=>window.inspect(u), j.url))); continue; }
    if(j.list){ console.log(j.url, JSON.stringify(await page.evaluate(u=>window.listClips(u), j.url))); continue; }
    const url = await page.evaluate(o=>window.renderModel(o), j);
    fs.mkdirSync(path.dirname(j.out),{recursive:true});
    fs.writeFileSync(j.out, Buffer.from(url.split(',')[1],'base64'));
    console.log('wrote', j.out);
  }
  await browser.close(); srv.close();
})().catch(e=>{ console.error(e); process.exit(1); });
