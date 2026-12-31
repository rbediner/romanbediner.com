#!/usr/bin/env node
/**
 * Invariant:
 * - Generated blog pages preserve referral attribution, owner-reviewed conversion, metadata,
 *   readable diagrams and the reviewed-content boundary.
 * Why this exists:
 * - Weekly editorial work must not leak drafts or silently break conversion.
 * What breaks if it fails:
 * - CI blocks stale public pages, broken discovery, or unsafe affiliate changes.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const root = path.resolve(__dirname, '../..');
require('./test-agentic-referrals.js');
const read = file => fs.readFileSync(path.join(root,file),'utf8');
cp.execFileSync(process.execPath,['scripts/content/build-blog.js','--check'],{cwd:root,stdio:'inherit'});
const article = read('blog/agentic-society/index.html');
const hub = read('blog/index.html');
for(const [file,html] of [['article',article],['hub',hub]]) {
  assert.equal((html.match(/<h1>/g)||[]).length,1,`${file} has one primary heading`);
  assert(html.includes('rel="canonical"'),`${file} canonical`);
  assert(html.includes('name="description"'),`${file} description`);
  assert(html.includes('name="twitter:image"'),`${file} social metadata`);
  for(const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(match[1]);
  assert(!/[\u2013\u2014]/.test(html),'Editorial copy avoids dash punctuation');
}
const ctas=[...article.matchAll(/<a[^>]+href="https:\/\/agenticsociety\.com\?ref=roman-967464"[^>]*>/g)];
assert.equal(ctas.length,1,'One closing conversion CTA');
ctas.forEach(m=>assert(m[0].includes('rel="sponsored noopener"'),'Sponsored referral relationship'));
assert(!article.includes('I may receive a commission'), 'Owner-rejected boilerplate absent; publication compliance is a separate gate');
assert(article.includes('Fractional COO') && !article.includes('Fractional CEO'));
assert.equal((article.match(/data-expand-diagram/g)||[]).length,2);
assert(article.includes('/resources/agentic-ai-employees/') && article.includes('/resources/ai-project-manager/'));
assert(hub.includes('/blog/agentic-society/'));
for(const route of ['/blog/','/blog/agentic-society/']) assert(read('sitemap.xml').includes(`https://romanbediner.com${route}</loc>`));
assert(read('blog/feed.xml').includes('https://romanbediner.com/blog/agentic-society/'));
assert(read('scripts/build/create-artifact.js').includes("'blog',"),'Deployment includes blog');
assert(read('scripts/runtime/blog.js').includes("analytics.environment !== 'production'"),'No preview partner telemetry');
for(const name of ['community-cover.svg','community-loop.svg','company-brain-team.svg','agentic-society-cover.png']) assert(fs.existsSync(path.join(root,'assets/blog',name)),`Missing ${name}`);
assert(fs.existsSync(path.join(root,'assets/asset-library/blog/solution-preparation-reference.svg')), 'Retired diagram retained in reference library');
const records=fs.readdirSync(path.join(root,'content/blog')).filter(f=>f.endsWith('.json')).map(f=>JSON.parse(read(`content/blog/${f}`)));
records.filter(p=>p.status==='draft').forEach(p=>{
  assert(!hub.includes(`/blog/${p.slug}/`),'Draft excluded from hub');
  assert(!fs.existsSync(path.join(root,'blog',p.slug,'index.html')),'Draft excluded from public tree');
});
console.log('PASS: blog discovery, editorial metadata, attribution, diagrams and draft boundary.');
// Empty Chat Test: preferred mobile variants remain native, readable and accessible.
const emptyChat = fs.readFileSync(path.join(root,'blog/empty-chat-test-ai-coding-handoff/index.html'),'utf8');
assert.equal((emptyChat.match(/<picture><source media="\(max-width: 640px\)"/g)||[]).length,3);
assert.equal((emptyChat.match(/data-expand-diagram/g)||[]).length,3);
for(const name of ['same-request','project-passport','release-receipt']) {
  assert(emptyChat.includes(`srcset="/assets/blog/empty-chat-${name}-mobile.svg"`));
  assert(emptyChat.includes(`<img src="/assets/blog/empty-chat-${name}.svg" alt="`));
  assert(fs.existsSync(path.join(root,`assets/blog/empty-chat-${name}-mobile.svg`)));
}
assert(emptyChat.includes('<details data-copy-prompt>') && emptyChat.includes('scripts/runtime/prompt-copy.js'));
assert(emptyChat.includes('<th scope="col">Before</th><th scope="col">After</th>'));
assert(emptyChat.includes('/services/#operator-development-ai-enablement'));
const diagramRuntime = fs.readFileSync(path.join(root,'scripts/runtime/blog.js'),'utf8');
assert(diagramRuntime.includes('expanded.src = source.currentSrc || source.src'));
// Exercise progressive enhancement and each actual scenario response without network or project execution.
const drillRuntime = fs.readFileSync(path.join(root,'scripts/runtime/handoff-drill.js'),'utf8');
assert(emptyChat.includes('data-drill-options hidden') && emptyChat.includes('data-drill-reference') && emptyChat.includes('aria-live="polite"'));
const drillVm = require('node:vm');
const choices = ['current','blocked','partial'].map(key => ({
  dataset:{drillChoice:key}, pressed:'false', listeners:{},
  setAttribute(name,value){if (name==='aria-pressed') this.pressed=value;},
  addEventListener(name,callback){this.listeners[name]=callback;}
}));
const answers = choices.map(choice => {
  const key=choice.dataset.drillChoice;
  const match=emptyChat.match(new RegExp('data-drill-answer="'+key+'">([^<]+)</span>'));
  assert(match, 'Every scenario has a static answer');
  return {dataset:{drillAnswer:key},textContent:match[1]};
});
const options={hidden:true}, reference={hidden:false}, result={hidden:true,textContent:''};
const drill={querySelector(sel){return {'[data-drill-options]':options,'[data-drill-reference]':reference,'[data-drill-result]':result}[sel]},querySelectorAll(sel){return sel==='[data-drill-choice]'?choices:answers}};
drillVm.runInNewContext(drillRuntime,{document:{querySelectorAll(){return [drill]}}});
assert.equal(options.hidden,false);assert.equal(reference.hidden,true);assert.equal(result.hidden,false);
for(const [i,expected] of ['HANDOFF PASS','HANDOFF BLOCKED','HANDOFF PARTIAL'].entries()){
  choices[i].listeners.click();
  assert(result.textContent.startsWith(expected) && result.textContent.includes('RELEASE NOT VERIFIED'));
  assert.equal(choices.filter(c=>c.pressed==='true').length,1);assert.equal(choices[i].pressed,'true');
}
assert(emptyChat.includes('partner resources, with referral links'));
for(const slug of ['modular-architecture-vibe-coding','who-checked-your-code','multiple-ai-agents-slow-mac','claude-ai-champions-training','claude-ai-enablement-small-company','managing-multiple-ai-assistants']){
  assert(emptyChat.includes('href="/blog/'+slug+'/"'));
  assert(fs.existsSync(path.join(root,'blog',slug,'index.html')));
}

// Keep community participation ahead of the supporting implementation example.
const source=read('content/blog/agentic-society.html.txt');
assert(source.indexOf('id="community"') < source.indexOf('id="participation"'));
assert(source.indexOf('id="participation"') < source.indexOf('id="examples"'));
for (const role of ['Project Manager','Chief of Staff','RevOps Engineer','AI Correspondent','Director of Fleet Orchestration and Engineering','Continuous Improvement Engineer','Staff Engineer','Solution Architect']) assert(source.includes(`<strong>${role}</strong>`), `Missing real fleet role ${role}`);
const words=html=>html.replace(/<[^>]*>/g,' ').split(/\s+/).filter(Boolean).length;
const example=source.match(/<section id="examples">([\s\S]*?)<\/section>/)[1];
assert(words(example)/words(source)<0.35, 'The fleet supports the community story');
assert(!source.includes('starting point for the room') && !source.includes('{{workDiagram}}'), 'Retired solution-preparation detour');
assert(source.includes('Bring the business problem. Let’s find your starting point.'), 'Preserve revised owner-selected closing invitation');
assert(source.includes('AZ Moyer') && source.includes('Adelle Archer'), 'Attributed public examples');
assert(article.includes('blog-contents') && article.includes('section-nav.js'), 'Compact progressive navigation');
assert(hub.includes('<h1>Blog</h1>') && hub.includes('resource-card resource-card--compact'), 'Blog uses the Resources landing and compact card components');
// Assert the actual shared component contract and crawlable search metadata.
for (const html of [hub, article]) {
  assert(html.includes('/styles/resources.css?'), 'Shared Resources stylesheet');
  assert(html.includes('shelf-callout resource-family-callout'), 'Shared introduction shelf');
  assert(html.includes('class="resource-meta"'), 'Shared metadata pills');
  assert.equal((html.match(/src="[^\"]*ga4-bootstrap.js"/g) || []).length, 1, 'One GA4 bootstrap');
  assert(html.includes('content="G-DVHD0KL633"'), 'Existing GA4 property');
}
assert(!hub.includes('RSS feed →') && !hub.includes('blog-feature-art'), 'No visible feed action or oversized cover card');
assert(!article.includes('article-rail') && article.includes('data-section-nav'), 'Shared article navigation');
assert(article.includes('class="fleet-title-deck"') && article.includes('<h1>Agentic Society</h1>'), 'Resource article opening');
const articleSchema = JSON.parse(article.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'][0];
assert(articleSchema.keywords.includes('Company Brain') && articleSchema.keywords.includes('AI community for business owners'), 'Specific search topics');
assert.equal(articleSchema.isPartOf['@id'], 'https://romanbediner.com/blog/#blog');
assert.equal(articleSchema.isAccessibleForFree, true);

// Exercise the real generator in disposable state; never mutate reviewed sources.
const os = require('os');
const temp = fs.mkdtempSync(path.join(os.tmpdir(),'rb-blog-contract-'));
try {
  // A multi-article fixture needs the actual diagram inputs for other ready posts.
  for (const file of ['index.html','sitemap.xml','scripts/content/build-blog.js','scripts/content/agentic-referrals.js','content/blog','assets/blog']) {
    const target=path.join(temp,file);
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.cpSync(path.join(root,file),target,{recursive:true});
  }
  const generate=()=>cp.execFileSync(process.execPath,['scripts/content/build-blog.js'],{cwd:temp,stdio:'pipe'});
  const record=path.join(temp,'content/blog/agentic-society.json');
  const post=JSON.parse(fs.readFileSync(record,'utf8'));
  post.status='draft';fs.writeFileSync(record,JSON.stringify(post));generate();
  assert(!fs.existsSync(path.join(temp,'blog/agentic-society/index.html')),'Retired draft page removed');
  for (const file of ['blog/index.html','blog/feed.xml','sitemap.xml']) {
    assert(!fs.readFileSync(path.join(temp,file),'utf8').includes('/blog/agentic-society/'),`Draft absent from ${file}`);
  }
  post.status='ready';post.toc.push(['missing-section','Missing section']);
  fs.writeFileSync(record,JSON.stringify(post));
  assert.throws(generate,/Missing article section/, 'Bad section navigation fails before output');
  // Exercise article-specific artwork through the real generator and its failure paths.
  post.toc=[['community','Fixture']];post.eyebrow='AI & OPS';
  post.diagrams={'test-diagram':{label:'Test shared scale',caption:'A < B',eyebrow:'Human attention'}};
  fs.writeFileSync(record,JSON.stringify(post));
  fs.writeFileSync(path.join(temp,'content/blog/agentic-society.html.txt'),'<section id="community">{{diagram:test-diagram}}</section>');
  fs.writeFileSync(path.join(temp,'assets/blog/test-diagram.svg'),'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 80" role="img" aria-label="Test"><title>Test</title><text x="10" y="30" font-family="Georgia,serif">Scale</text></svg>');
  generate();
  const custom=fs.readFileSync(path.join(temp,'blog/agentic-society/index.html'),'utf8');
  assert(custom.includes('AI &amp; OPS') && custom.includes('A &lt; B'),'Article labels and captions are escaped');
  assert(custom.includes('class="diagram-serif"') && custom.includes('aria-label="Test shared scale"'),'Custom diagram inherits site fonts and accessible description');
  delete post.diagrams['test-diagram'].label;fs.writeFileSync(record,JSON.stringify(post));
  assert.throws(generate,/Missing diagram description/,'Undescribed artwork is refused');
  fs.writeFileSync(path.join(temp,'content/blog/agentic-society.html.txt'),'<section id="community">{{diagram:../../private}}</section>');
  assert.throws(generate,/Unresolved template/,'Diagram tokens cannot read arbitrary paths');
} finally { fs.rmSync(temp,{recursive:true,force:true}); }

// Conversion is intent only, with an explicit production hostname/environment fence.
const vm=require('vm');
for (const [hostname,environment,count] of [['romanbediner.com','production',1],['rbediner.github.io','production',0],['romanbediner.com','preview',0]]) {
  let click;const events=[];
  const link={dataset:{partnerCta:'opening',article:'agentic-society'},hasAttribute:()=>true,addEventListener:(_,fn)=>{click=fn;}};
  vm.runInNewContext(read('scripts/runtime/blog.js'),{
    document:{querySelector:()=>null,querySelectorAll:selector=>selector.includes('data-partner-cta')?[link]:[]},
    window:{location:{hostname},__rbAnalytics:{environment,trackEvent:(...event)=>events.push(event)}}
  });
  click();assert.equal(events.length,count);
  if(count)assert.equal(events[0][0],'partner_click');
}

// Preserve the recovered brief utility without claiming it writes weekly articles.
const pipeline=require('../../scripts/content/blog-pipeline.js');
assert.throws(()=>pipeline.validateWeek('2026-11-03'),/Monday/);
assert.throws(()=>pipeline.validateWeek('2026-02-30'),/real calendar/);
assert.throws(()=>pipeline.resolveDestination(path.join(root,'private-drafts')),/outside/);
const queue=fs.mkdtempSync(path.join(os.tmpdir(),'rb-blog-brief-'));
try {
  const first=pipeline.run({week:'2026-11-02',output:queue,write:true});
  const bytes=fs.readFileSync(first.file,'utf8');
  assert.equal(pipeline.run({week:'2026-11-02',output:queue,write:true}).status,'existing');
  assert.equal(fs.readFileSync(first.file,'utf8'),bytes,'Existing brief never overwritten');
  assert.equal(first.brief.publication.productionApproved,false);
  assert.notEqual(pipeline.run({week:'2026-11-09',output:queue,write:false}).brief.topic.slug,first.brief.topic.slug);
} finally { fs.rmSync(queue,{recursive:true,force:true}); }
console.log('PASS: actual draft retirement, section integrity, telemetry fence and private brief replay.');

// The approved revenue example must keep its source identity and accounting distinctions.
const crypto = require('crypto');
const revenue = read('blog/customer-paid-crm/index.html');
assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'assets/blog/revenue-data-flow.svg'))).digest('hex'),'334429954a3cbe2dd944ec20f5776498b1891bc7e574b6dd36179f6b3bd91a9c','Approved diagram bytes');
for(const text of ['This is a fictional customer.','$1,870','$970','$900','neither adds MRR or ARR','monthly recurring revenue (MRR)','annual recurring revenue (ARR)']) assert(revenue.includes(text),text);
assert.equal((revenue.match(/data-blog-contact="closing"/g)||[]).length,1,'One article-specific invitation');
assert(revenue.includes('id="sources"') && revenue.includes('id="agentic-society-resources"'),'Independent sources and community resources remain separate');
for(const file of ['blog/index.html','blog/feed.xml','sitemap.xml']) assert(read(file).includes('/blog/customer-paid-crm/'),file+' discovers new article');
console.log('PASS: customer revenue accounting, approved artwork and discovery contract.');
