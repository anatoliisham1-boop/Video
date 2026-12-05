// usage: node make_thumb.js <photo> <out.png> "<LINE 1>" "<LINE 2>" <x> <y> [rx] [ry] [left|right]
const {chromium}=require('playwright'),path=require('path');
const [photo,out,l1,l2,x,y,rx='130',ry='110',side='right']=process.argv.slice(2);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
const q=new URLSearchParams({photo:'file://'+path.resolve(photo),l1,l2,x,y,rx,ry,side});
await p.goto('file://'+__dirname+'/thumb.html?'+q);await p.waitForTimeout(500);await p.screenshot({path:out});await b.close();})();
