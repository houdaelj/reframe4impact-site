const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:627}});
for(const l of ['fr','en']){await p.goto('file://'+process.cwd()+'/tools/images/out/'+l+'.html');await p.waitForTimeout(1500);await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:'tools/images/out/og-'+l+'.png'});}
await p.setViewportSize({width:512,height:512});await p.goto('file://'+process.cwd()+'/tools/images/out/icon.html');await p.screenshot({path:'tools/images/out/icon-512.png'});
await b.close();})();
