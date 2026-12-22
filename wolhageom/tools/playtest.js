// usage: node stage.js <root> <out> <query> <mode> ; STEPS env
const {chromium} = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2]), OUT = process.argv[3], QS = process.argv[4]||'', MODE = process.argv[5]||'desk';
const MIME = {'.html':'text/html','.js':'text/javascript','.png':'image/png','.json':'application/json','.woff2':'font/woff2'};
const srv = http.createServer((q,s)=>{ let u=decodeURIComponent(q.url.split('?')[0]); if(u==='/') u='/index.html'; const p=path.join(ROOT,u);
  if(!p.startsWith(ROOT)||!fs.existsSync(p)||fs.statSync(p).isDirectory()){s.writeHead(404);return s.end();}
  s.writeHead(200,{'content-type':MIME[path.extname(p)]||'application/octet-stream'}); fs.createReadStream(p).pipe(s); });
const sleep = ms => new Promise(r=>setTimeout(r,ms));
(async()=>{
  await new Promise(r=>srv.listen(0,r)); const port = srv.address().port;
  const browser = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const ctxOpt = MODE==='phone' ? {viewport:{width:475,height:920},isMobile:true,hasTouch:true} : MODE==='land' ? {viewport:{width:920,height:430},isMobile:true,hasTouch:true} : {viewport:{width:1152,height:648}};
  const ctx = await browser.newContext(ctxOpt); const page = await ctx.newPage();
  const errs = []; page.on('console', m=>{ if(m.type()==='error') errs.push(m.text()); });
  page.on('pageerror', e=>errs.push('pageerror: '+e.message+' '+(e.stack||'').split('\n').slice(1,3).join(' ')));
  await page.goto(`http://127.0.0.1:${port}/?${QS}`);
  await sleep(3000);
  for (const st of JSON.parse(process.env.STEPS||'[]')) {
    if (st.eval) { const r = await page.evaluate(st.eval).catch(e=>'ERR '+e.message); if (r!==undefined) console.log('eval:', JSON.stringify(r).slice(0,400)); }
    if (st.down) for (const k of st.down) await page.keyboard.down(k);
    if (st.wait) await sleep(st.wait);
    if (st.up) for (const k of st.up) await page.keyboard.up(k);
    if (st.press) for (const k of st.press) { await page.keyboard.press(k); await sleep(st.gap||90); }
    if (st.tap) await page.tap(st.tap).catch(e=>errs.push('tap '+e.message));
    if (st.shot) await page.screenshot({path:OUT+'_'+st.shot+'.png'});
  }
  console.log(errs.slice(0,20).join('\n') || 'no errors');
  await browser.close(); srv.close();
})().catch(e=>{console.error(e); process.exit(1);});
