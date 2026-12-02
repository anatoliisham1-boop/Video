const { chromium } = require('playwright');
const ids=['title','t0125','t0129','truss1','truss2','size','timeline1','risk','wire','salvage','newbridge','bridges68','mem0','mem1','mem2','mem3','mem4','mem5','mem6','end','question','skyway','nov2025'];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
for(const id of ids){await p.goto('file://'+__dirname+'/graphics.html?'+id);await p.waitForTimeout(150);await p.screenshot({path:__dirname+'/'+id+'.png'});}
await b.close();console.log('rendered',ids.length)})();
