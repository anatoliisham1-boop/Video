const {chromium}=require('playwright');
const S={avatar:[800,800],banner:[2560,1440],mark:[300,300],logo:[1600,400]};
(async()=>{const b=await chromium.launch();
for(const [id,[w,h]] of Object.entries(S)){const p=await b.newPage({viewport:{width:w,height:h}});
await p.goto('file://'+__dirname+'/brand4.html?'+id);await p.waitForTimeout(500);
await p.screenshot({path:__dirname+'/'+id+'.png',omitBackground:id==='mark'});await p.close();}
await b.close();})();
