const {chromium}=require('playwright');
const ids=['title','t512','alt','landed','onboard','plugloc','plug','plugbolts','plugup','dims','seats','route','sept','record','norecord','days30','tenyrs','lights','grounded','recs','verdict','paper','end'];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
for(const id of ids){await p.goto('file://'+__dirname+'/graphics.html?'+id);await p.waitForTimeout(120);await p.screenshot({path:__dirname+'/'+id+'.png'});}
if(process.argv[2]==='counter'){require('fs').mkdirSync(__dirname+'/counter',{recursive:true});
 const N=300;for(let i=0;i<N;i++){const f=i<270?Math.round(1+153*Math.pow(i/269,1.6)):(i<285?154:155);
  await p.goto('file://'+__dirname+'/graphics.html?counter&f='+f);await p.screenshot({path:__dirname+`/counter/${String(i).padStart(3,'0')}.png`});}}
await b.close();console.log('ok')})();
