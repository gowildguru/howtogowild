import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const root=path.resolve(new URL('../',import.meta.url).pathname);
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
function pages(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()&&e.name!=='.git'?pages(path.join(dir,e.name)):e.name.endsWith('.html')?[path.join(dir,e.name)]:[]);}
test('all pages carry the logo, footer tagline, and Tools/Calendar/Blog/More navigation',()=>{
 for(const file of pages(root)){
  const html=fs.readFileSync(file,'utf8');
  const header=html.match(/<header id="site-navigation"[\s\S]*?<\/header>/)[0];
  const labels=[...header.matchAll(/<span>(Tools|Calendar|Blog|More|Home)<\/span>/g)].map(m=>m[1]);
  assert.deepEqual(labels,['Tools','Calendar','Blog','More'],file);
  assert.match(header,/images\/logo\.svg/);
  assert.match(html,/An independent travel guide/);
  assert.match(html,/not affiliated with/);
  assert.doesNotMatch(html,/(?:Back|Return) to How\s*To\s*GoWild/i);
 }
});
test('homepage links open each tool on the dedicated page with all four original templates',()=>{
 const home=read('index.html'),tools=read('tools.html');
 for(const [name,template] of [['elite-status','eliteStatusTemplate'],['award-booking','awardBookingTemplate'],['booking-timeline','bookingTimelineTemplate'],['card-analyzer','cardAnalyzerTemplate']]){
  assert.ok(home.includes(`tools.html#${name}`));
  assert.ok(!home.includes(`id="${template}"`));
  assert.ok(tools.includes(`id="${template}"`));
 }
});
function heroHarness(saved,reduced=false){
 let timer;let selection=saved;const attrs=new Map();
 const buttons=['new','expert'].map(experience=>({dataset:{experience},setAttribute(k,v){attrs.set(experience+':'+k,v)},addEventListener(type,fn){this.click=fn}}));
 const panels=['new','expert'].map(x=>({id:'hero-'+x,hidden:true}));
 const classes=new Set();
 const hero={hidden:false,offsetWidth:900,querySelectorAll:s=>s==='[data-experience]'?buttons:panels,getAnimations:()=>[],classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)},contains:()=>false,getBoundingClientRect:()=>({height:450}),animate:()=>({finished:Promise.resolve()})};
 const context={document:{querySelector:s=>s==='.experience-hero'?hero:null,activeElement:null},window:{matchMedia:()=>({matches:reduced}),addEventListener(){}},localStorage:{getItem:()=>selection,setItem:(k,v)=>selection=v},setTimeout:fn=>(timer=fn,1),clearTimeout:()=>{timer=null}};
 vm.runInNewContext(read('hero-experience.js'),context);
 return {hero,buttons,panels,classes,get selection(){return selection},runTimer:()=>timer?.()};
}
test('remembered expert visits replay takeoff before collapsing; new users keep the introduction',async()=>{
 for(let visit=0;visit<2;visit++){
  const h=heroHarness('expert');assert.ok(h.classes.has('is-taking-off'));assert.equal(h.panels[1].hidden,false);assert.equal(h.hero.hidden,false);await h.runTimer();assert.equal(h.hero.hidden,true);
 }
 const h=heroHarness('new');assert.equal(h.panels[0].hidden,false);assert.equal(h.hero.hidden,false);assert.equal(h.runTimer(),undefined);
});
test('first visit shows the selector; changing from expert to new cancels collapse',async()=>{
 const h=heroHarness(null);assert.ok(h.panels.every(p=>p.hidden));h.buttons[1].click();assert.equal(h.selection,'expert');h.buttons[0].click();assert.equal(h.selection,'new');await h.runTimer();assert.equal(h.hero.hidden,false);assert.equal(h.panels[0].hidden,false);
});
