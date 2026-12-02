const {chromium}=require('playwright');
const sizes={avatar:[800,800],banner:[2560,1440],mark:[300,300],logo:[1600,400]};
(async()=>{const b=await chromium.launch();
for(const [id,[w,h]] of Object.entries(sizes)){const p=await b.newPage({viewport:{width:w,height:h}});
await p.goto('file://'+__dirname+'/brand.html?'+id);await p.waitForTimeout(300);
await p.screenshot({path:__dirname+'/'+id+'.png',omitBackground:id==='mark',clip:{x:0,y:0,width:w,height:h}});await p.close();}
await b.close();})();
