/** Advisory diagnostic. No Cloudflare settings are modified.
 * API quotas, temporary PSI outages or UA-based blocks are reported as evidence,
 * not silently treated as a DNS bug.
 */
import {writeFileSync,appendFileSync} from 'node:fs';
const origin='https://numberspinner.com';
const results=[];
const agents=[
  ['normal','Mozilla/5.0 (compatible; NumberSpinnerReachability/1.0)'],
  ['Googlebot','Googlebot/2.1 (+http://www.google.com/bot.html)'],
  ['OAI-SearchBot','Mozilla/5.0 (compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)'],
  ['Claude-SearchBot','Claude-SearchBot/1.0'],
  ['PerplexityBot','PerplexityBot/1.0'],
  ['Bingbot','Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)'],
  ['ChatGPT-User','Mozilla/5.0 (compatible; ChatGPT-User/1.0; +https://openai.com/bot)']
];
const routes=['/','/random-number-wheel/','/random-number-wheel/1-100/','/random-number-wheel/1-8/','/random-number-wheel/1-30/','/about/','/de/','/de/ja-nein-generator/','/de/namensrad/','/robots.txt','/sitemap.xml'];
async function check(path,agent){
  const url=origin+path;
  try{
    const response=await fetch(url,{redirect:'manual',headers:{'user-agent':agent},signal:AbortSignal.timeout(14000)});
    const body=await response.text();
    const contentType=response.headers.get('content-type')||'';
    const xRobotsTag=response.headers.get('x-robots-tag')||'';
    const isRobots=path==='/robots.txt',isSitemap=path==='/sitemap.xml';
    const isHtml=!isRobots&&!isSitemap;
    const metaTags=body.match(/<meta\b[^>]*>/gi)||[];
    const noindex=metaTags.some(t=>/\bname=["'](?:robots|googlebot|bingbot|oai-searchbot)["']/i.test(t)&&/\bcontent=["'][^"']*\bnoindex\b/i.test(t));
    const expectedBody=isRobots?body.includes('Sitemap: '+origin+'/sitemap.xml')&&!/^Disallow:\s*\/\s*$/mi.test(body)
      :isSitemap?body.includes('<loc>'+origin+'/</loc>')&&body.includes('<loc>'+origin+'/random-number-wheel/1-30/</loc>')
      :/<title\b[^>]*>[^<]*Number Spinner<\/title>/i.test(body)&&body.includes('href="'+url+'"');
    const expectedType=isHtml?contentType.includes('text/html'):isRobots?contentType.includes('text/plain'):contentType.includes('xml');
    const accessible=response.status===200&&!response.headers.get('cf-mitigated')&&!/\bnoindex\b/i.test(xRobotsTag)&&!noindex&&expectedBody&&expectedType;
    return {
      path,accessible,expectedBody,expectedType,metaNoindex:noindex,
      status:response.status,contentType:response.headers.get('content-type'),
      cfMitigated:response.headers.get('cf-mitigated'),
      server:response.headers.get('server'),location:response.headers.get('location'),
      xRobotsTag:response.headers.get('x-robots-tag'),
      bodyPrefix:body.slice(0,120).replace(/\s+/g,' '),
      hasExpectedTitle:body.includes('Number Spinner')||body.includes('Sitemap: https://numberspinner.com/sitemap.xml')
    };
  }catch(error){return {path,accessible:false,error:String(error)}}
}
for(const [name,agent] of agents){
  const pages=[];
  for(let i=0;i<routes.length;i+=4){
    pages.push(...await Promise.all(routes.slice(i,i+4).map(path=>check(path,agent))));
  }
  results.push({kind:'crawler',agent:name,pages});
}
for(const type of ['A','AAAA']){
  try{
    const r=await fetch('https://dns.google/resolve?name=numberspinner.com&type='+type,{signal:AbortSignal.timeout(12000)});
    const json=await r.json();
    results.push({kind:'dns',type,http:r.status,rcode:json.Status,records:(json.Answer||[]).map(x=>x.data)});
  }catch(error){results.push({kind:'dns',type,error:String(error)})}
}
try{
  const endpoint='https://pagespeedonline.googleapis.com/pagespeedonline/v5/runPagespeed?url='+
    encodeURIComponent(origin+'/')+'&strategy=mobile&category=performance';
  const response=await fetch(endpoint,{signal:AbortSignal.timeout(90000)});
  const json=await response.json().catch(()=>({}));
  results.push({kind:'pagespeed-api',http:response.status,
    error:json.error?{code:json.error.code,message:json.error.message,status:json.error.status}:null,
    finalUrl:json.lighthouseResult?.finalUrl||null,
    score:json.lighthouseResult?.categories?.performance?.score??null,
    warnings:(json.lighthouseResult?.runWarnings||[]).slice(0,3)});
}catch(error){results.push({kind:'pagespeed-api',error:String(error)})}
const probes=results.filter(r=>r.kind==='crawler').flatMap(r=>r.pages.map(p=>({agent:r.agent,...p})));
const inaccessible=probes.filter(p=>!p.accessible).map(p=>({agent:p.agent,path:p.path,status:p.status??null,error:p.error??null,cfMitigated:p.cfMitigated??null,expectedBody:p.expectedBody??false,metaNoindex:p.metaNoindex??false,xRobotsTag:p.xRobotsTag??null}));
const summary={probeType:'Synthetic user-agent requests from GitHub, not verified crawler IPs or proof of indexing',total:probes.length,accessible:probes.length-inaccessible.length,inaccessible};
const report={timestamp:new Date().toISOString(),origin,summary,results};
if(inaccessible.length) console.warn('::warning::'+inaccessible.length+' synthetic crawler requests failed; inspect JSON artifact, CDN security settings and crawler IP policy.');
if(process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY,
  '# Search/AI access diagnostic\n\n'+summary.probeType+'\n\n'+summary.accessible+'/'+summary.total+' requests passed HTTP, content and indexability checks.\n\n'+inaccessible.map(p=>'- '+p.agent+' '+p.path+': '+(p.status??p.error??'check failed')).join('\n')+'\n');
writeFileSync('crawler-pagespeed-diagnostic.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
