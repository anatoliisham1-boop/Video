const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1600,height:940}});
for(const v of ['case','sign','print','mono']){await p.goto('file://'+__dirname+'/d2.html?'+v);await p.waitForTimeout(500);await p.screenshot({path:__dirname+'/v2_'+v+'.png'});}await b.close();})();
