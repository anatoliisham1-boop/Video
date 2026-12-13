const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1080,height:1920}});
const S=require('./shorts.json');
for(const s of S){
 await pg.goto('file://'+path.resolve('overlay.html')+'?'+s.id+'#'+encodeURIComponent(JSON.stringify(s)));await pg.waitForTimeout(300);
 await pg.screenshot({path:`build/${s.id}_overlay.png`,omitBackground:true});
 if(s.end_card){await pg.goto('file://'+path.resolve('endcard.html')+'?'+s.id+'#'+encodeURIComponent(s.end_card));await pg.waitForTimeout(300);
  await pg.screenshot({path:`build/${s.id}_end.png`});}
}
await b.close();})();
