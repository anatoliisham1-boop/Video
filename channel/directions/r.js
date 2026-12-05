const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1600,height:980}});
for(const v of ['case','sign','print','mono']){await p.goto('file://'+__dirname+'/d.html?'+v);await p.waitForTimeout(400);await p.screenshot({path:__dirname+'/direction_'+v+'.png'});}await b.close();})();
