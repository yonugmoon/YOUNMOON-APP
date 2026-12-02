const { chromium } = require('playwright');
const fs=require('fs'),path=require('path');
const MIME={'.html':'text/html','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.json':'application/json'};
module.exports=async function open(){
  const b=await chromium.launch();
  const p=await b.newPage({viewport:{width:1920,height:1080}});
  await p.route('http://local.test/**',r=>{const f=path.join(__dirname,decodeURIComponent(new URL(r.request().url()).pathname));
    if(!fs.existsSync(f))return r.fulfill({status:404,body:''});r.fulfill({status:200,contentType:MIME[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)})});
  p.on('pageerror',e=>console.log('ERR',e.message));
  p.on('console',m=>{if(m.type()=='error')console.log('CON',m.text().slice(0,200))});
  await p.goto('http://local.test/'+(process.env.PAGE||'motion3.html'));
  await p.waitForFunction(()=>window.READY===true,{timeout:90000});
  return {b,p};
};
