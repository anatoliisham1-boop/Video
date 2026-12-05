const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:800,height:800}});
for(const v of ['crack','ring','curve']){await p.goto('file://'+__dirname+'/c.html?'+v);await p.waitForTimeout(200);await p.screenshot({path:__dirname+'/avatar_'+v+'.png'});}await b.close();})();
