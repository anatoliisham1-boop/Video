const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
for(const v of ['a','b']){await p.goto('file://'+__dirname+'/thumb.html?v='+v);await p.waitForTimeout(400);await p.screenshot({path:__dirname+'/thumbnail_'+v+'.png'});}
await b.close();})();
