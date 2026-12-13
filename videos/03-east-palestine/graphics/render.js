const {chromium}=require('playwright');
const ids=['title','t437','train','route','bearing','hbd','hbd1','hbd2','hbd3','alarm','cars','t904','evac','vcm','poly','blast','q1','oxy','temps','room','min13','costs','report','verdict','end'];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
for(const id of ids){await p.goto('file://'+__dirname+'/graphics.html?'+id);await p.waitForTimeout(120);await p.screenshot({path:__dirname+'/'+id+'.png'});}
for(let n=1;n<=6;n++){await p.goto('file://'+__dirname+'/graphics.html?chain&n='+n);await p.waitForTimeout(100);await p.screenshot({path:__dirname+'/chain'+n+'.png'});}
await b.close();console.log('ok')})();
