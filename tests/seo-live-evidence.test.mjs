import {test} from 'node:test';import assert from 'node:assert/strict';import {liveEvidence} from '../scripts/seo-live-evidence.mjs';
const origin='https://example.org',approved=['/'],rows=[{route:'/',http_status:200,final_url:origin+'/',canonical:[origin+'/'],robots_meta:['index,follow']}],ok={sitemapValid:true,expectedRevision:'sha',homeRevision:'sha'};
test('accepted approved route observation',()=>assert.equal(liveEvidence(origin,approved,rows,[origin+'/'],ok).status,'PASS'));
test('missing revision and sitemap remain incomplete',()=>{assert.equal(liveEvidence(origin,approved,rows,[origin+'/'],{...ok,homeRevision:null}).status,'PARTIAL');const r=liveEvidence(origin,approved,rows,[],{...ok,sitemapValid:false});assert.equal(r.status,'PARTIAL');assert.equal(r.pages[0].sitemap_listed,null);});
test('failed original audit cannot become baseline',()=>assert.equal(liveEvidence(origin,approved,rows,[origin+'/'],{...ok,failures:['HTTP failure']}).status,'FAIL'));
