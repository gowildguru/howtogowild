import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root = new URL('../', import.meta.url);
const posts = JSON.parse(fs.readFileSync(new URL('blog/posts.json', root), 'utf8'));
const scheduled = posts.find(post => post.url === 'blog/2026-airline-rankings.html');
const listing = fs.readFileSync(new URL('latest-blog.js', root), 'utf8');
const search = fs.readFileSync(new URL('search.js', root), 'utf8');
const sample = {title:'Existing date-only post',url:'blog/existing.html',date:'2026-12-30',published:true};
function clock(instant) {
  const now = Date.parse(instant);
  return class extends Date { constructor(...args) { super(...(args.length ? args : [now])); } static now() { return now; } };
}
class Element {
  constructor() { this.children = []; this.dataset = {}; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  addEventListener() {}
  setAttribute() {}
}
async function listed(data, instant) {
  const grid = new Element(), status = new Element();
  const context = {Date:clock(instant),Intl,URL,AbortController,setTimeout,clearTimeout,
    document:{baseURI:'https://www.howtogowild.com/blog.html',getElementById:id=>({latestBlogPosts:grid,latestBlogStatus:status}[id]||null),createElement:()=>new Element()},
    fetch:async()=>({ok:true,json:async()=>data})};
  vm.runInNewContext(listing.replace('  loadPosts();','  globalThis.finished = loadPosts();'), context);
  await context.finished;
  return grid.children.map(article=>article.children[0].href);
}
function indexed(data, instant) {
  const start = search.indexOf('    const publicationNow = Date.now();');
  const end = search.indexOf('    async function indexPost(',start);
  assert.ok(start>=0 && end>start);
  return vm.runInNewContext(search.slice(start,end)+'\n publishedPosts.map(entry=>entry.url);',{
    Date:clock(instant),posts:data,URL,siteRoot:new URL('https://www.howtogowild.com/'),window:{location:{origin:'https://www.howtogowild.com'}}
  });
}
test('scheduled articles enter listing and search at their configured publication time',async()=>{
  for (const post of posts.filter(post => post.publishAt && post.published !== false)) {
    const release = Date.parse(post.publishAt);
    assert.ok(Number.isFinite(release), post.url);
    const existing = {...sample, date:'2020-01-01'};
    for (const [instant,visible] of [[new Date(release-1000).toISOString(),false],[new Date(release).toISOString(),true]]) {
      for(const urls of [await listed([post,existing],instant),indexed([post,existing],instant)]) {
        assert.equal(urls.some(url=>url.endsWith('/'+post.url)),visible,post.url+' '+instant);
        assert.ok(urls.some(url=>url.endsWith('/existing.html')),'date-only posts still publish');
      }
    }
  }
});
test('invalid scheduled timestamps and unpublished posts stay out of listing and search',async()=>{
  const invalid=[{...scheduled,publishAt:'invalid'},{...scheduled,publishAt:123},{...scheduled,published:false}];
  for(const urls of [await listed(invalid,'2027-01-01T00:00:00Z'),indexed(invalid,'2027-01-01T00:00:00Z')]) assert.equal(urls.length,0);
});
test('review disclosures open and close with accessible state',()=>{
  const review={hidden:false};
  const attributes=new Map([['aria-controls','rating-25'],['aria-expanded','true']]);
  let click;
  const button={hidden:true,getAttribute:key=>attributes.get(key),setAttribute:(key,value)=>attributes.set(key,value),addEventListener:(event,fn)=>{click=fn;}};
  vm.runInNewContext(fs.readFileSync(new URL('blog/airline-rankings-2026.js',root),'utf8'),{document:{querySelectorAll:()=>[button],getElementById:()=>review}});
  assert.equal(review.hidden,true);assert.equal(button.hidden,false);assert.equal(attributes.get('aria-expanded'),'false');
  click();assert.equal(review.hidden,false);assert.equal(attributes.get('aria-expanded'),'true');
  click();assert.equal(review.hidden,true);assert.equal(attributes.get('aria-expanded'),'false');
});

