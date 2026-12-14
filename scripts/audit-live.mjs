/**
 * Post-deployment HTTP + SEO checks for numberspinner.com.
 * Run with: npm run audit:live
 * This DOES NOT modify Cloudflare or prove GSC indexing.
 */
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {liveEvidence} from './seo-live-evidence.mjs';
import {navigationProblems} from './navigation-contract.mjs';
const ROOT = 'https://numberspinner.com';
const HOST = 'numberspinner.com';
const PAGE_ALIAS = 'https://random-wheel-58c.pages.dev';
const approved = [
  '/', '/random-number-wheel/', '/random-number-wheel/1-3/',
  '/random-number-wheel/1-4/', '/random-number-wheel/1-5/',
  '/random-number-wheel/1-6/', '/random-number-wheel/1-20/',
  '/random-number-wheel/1-100/', '/random-number-wheel/1-8/', '/random-number-wheel/1-30/',
  '/tools/', '/about/',
  '/privacy/', '/terms/', '/contact/',
  '/de/', '/de/ja-nein-generator/', '/de/namensrad/'
];
const held = [
  '/random-word-wheel/', '/random-letter-wheel/', '/yes-or-no-wheel/',
  ...[2,7,10,15,50,200,1000,10000].map(n=>'/random-number-wheel/1-'+n+'/')
];
const failures=[],checks=[],recommendations=[],seoPages=[];
let sitemapLocations=[],sitemapValid=false,homeRevision=null;
const report=(label,good,details='',required=true)=>{
  checks.push({label,passed:good,details,required});
  if(!good){
    const message=label+(details?': '+details:'');
    (required?failures:recommendations).push(message);
  }
};
async function request(url,redirect='manual'){
  const response=await fetch(url,{redirect,headers:{'user-agent':'NumberSpinnerPostDeployAudit/1.0'},signal:AbortSignal.timeout(12000)});
  const body=await response.text();
  return {response,body};
}
function attr(tag,key){
  return tag?.match(new RegExp('\\b'+key+'=["\\x27]([^"\\x27]*)["\\x27]','i'))?.[1]||'';
}
function getMeta(html,key){
  const tags=html.match(/<meta\b[^>]*>/gi)||[];
  const tag=tags.find(t=>attr(t,'name').toLowerCase()===key.toLowerCase());
  return attr(tag,'content');
}
function getCanonical(html){
  return (html.match(/<link\b[^>]*>/gi)||[]).filter(t=>attr(t,'rel').toLowerCase()==='canonical').map(t=>attr(t,'href'));
}
async function checkPage(path,indexable){
  const label=path+' ['+(indexable?'index':'hold')+']';
  try{
    const {response,body}=await request(ROOT+path);
    const xRobots=response.headers.get('x-robots-tag')||'';
    if(path==='/'||path==='/de/'){
      report(label+' nosniff',response.headers.get('x-content-type-options')?.toLowerCase()==='nosniff');
      report(label+' referrer policy',response.headers.get('referrer-policy')?.includes('strict-origin-when-cross-origin')===true);
      report(label+' permissions policy',['camera=()','microphone=()','geolocation=()'].every(v=>(response.headers.get('permissions-policy')||'').includes(v)));
      report(label+' no external Google Fonts',!body.includes('fonts.googleapis.com')&&!body.includes('fonts.gstatic.com'));
    }
    if(path==='/privacy/')report(label+' accurate Cloudflare beacon and local font disclosure',body.includes('Cloudflare Web Analytics')&&body.includes('Visual fonts are served as static files'));
    const robots=getMeta(body,'robots').toLowerCase();
    const canonicals=getCanonical(body);
    const navProblems=navigationProblems(body,path);
    report(label+' navigation contract',navProblems.length===0,navProblems.join('; '));
    const lang=path.startsWith('/de/')?'de':'en';
    report(label+' language',attr((body.match(/<html\b[^>]*>/i)||[])[0],'lang')===lang);
    const alternates=(body.match(/<link\b[^>]*>/gi)||[]).filter(t=>attr(t,'rel')==='alternate'&&attr(t,'hreflang'));
    if(path==='/'||path==='/de/')report(label+' genuine reciprocal locale pair',alternates.length===2&&['en','de'].every(code=>alternates.some(t=>attr(t,'hreflang')===code&&attr(t,'href')===ROOT+(code==='en'?'/':'/de/'))));
    else report(label+' no false language alternates',alternates.length===0);
    report(label+' HTTP',response.status===200,'status '+response.status);
    report(label+' title & H1',/<title\b[^>]*>[^<]+<\/title>/i.test(body)&&/<h1\b[^>]*>/i.test(body));
    report(label+' robots',indexable
      ? !robots.includes('noindex')&&!xRobots.toLowerCase().includes('noindex')&&!!robots
      : robots.includes('noindex'),'meta='+robots+' header='+xRobots);
    report(label+' canonical',indexable
      ? canonicals.length===1&&canonicals[0]===ROOT+path
      : canonicals.length===0,canonicals.join(', '));
    const jsonLd=[...body.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
    if(indexable){
      const p={route:path,http_status:response.status,final_url:response.url};
      if(response.status===200&&/html/i.test(response.headers.get('content-type')||'')){
        p.title=body.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'';
        p.description=getMeta(body,'description');p.h1=[...body.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map(m=>m[1]);
        p.canonical=canonicals;p.robots_meta=[robots,xRobots].filter(Boolean);
        p.schema_count=jsonLd.length;p.schema_sha256=createHash('sha256').update(JSON.stringify(jsonLd.map(m=>m[1]))).digest('hex');
      }
      seoPages.push(p);if(path==='/')homeRevision=getMeta(body,'number-spinner-deployment');
    }
    const schemas=[];
    for(const match of jsonLd){
      try{schemas.push(JSON.parse(match[1]));}
      catch{report(label+' JSON-LD syntax',false);}
    }
    const websites=schemas.filter(x=>x['@type']==='WebSite');
    const applications=schemas.filter(x=>x['@type']==='WebApplication');
    if(path==='/'){
      report('Homepage WebSite JSON-LD',websites.length===1
        && websites[0].name==='Number Spinner'
        && websites[0].url===ROOT+'/'
        && websites[0].sameAs==='https://github.com/garrison2025/Random-Wheel');
      report('Homepage OG site name',/<meta\b[^>]*property=["']og:site_name["'][^>]*content=["']Number Spinner["']/i.test(body));
    }
    const geoToolPaths=new Set([
      '/', '/random-number-wheel/', '/random-number-wheel/1-3/',
      '/random-number-wheel/1-4/', '/random-number-wheel/1-5/',
      '/random-number-wheel/1-6/', '/random-number-wheel/1-20/',
      '/random-number-wheel/1-100/', '/random-number-wheel/1-8/', '/random-number-wheel/1-30/', '/de/', '/de/ja-nein-generator/', '/de/namensrad/'
    ]);
    if(geoToolPaths.has(path)){
      const app=applications[0];
      report(label+' visible GEO facts',body.includes('data-geo-tool="'+path+'"')
        && body.includes('/about/#how-results-are-generated'));
      report(label+' WebApplication JSON-LD',applications.length===1
        && app?.url===ROOT+path
        && typeof app?.name==='string' && body.includes(app.name)
        && typeof app?.description==='string' && app.description.length>50
        && app.inLanguage===(path.startsWith('/de/')?'de':'en')
        && app.isAccessibleForFree===true
        && app.applicationCategory==='UtilitiesApplication'
        && app.sameAs==='https://github.com/garrison2025/Random-Wheel'
        && app.maintainer?.name==='Number Spinner'
        && Array.isArray(app.featureList) && app.featureList.length>=3
        && !('aggregateRating' in app) && !('review' in app));
    } else if(applications.length>0) report(label+' held/support page has no WebApplication',false);
    if(path==='/about/'){
      const documentation=schemas.filter(x=>x['@type']==='TechArticle');
      report('Methodology real publisher and reviewed date',
        documentation.length===1
        && documentation[0].author?.name==='Number Spinner'
        && documentation[0].dateModified==='2026-11-12'
        && body.includes('datetime="2026-11-12"'));
    }
  }catch(error){report(label,false,String(error));}
}
async function checkRedirect(origin,tag){
  const suffix='/random-number-wheel/1-3/?audit=1';
  try{
    const {response}=await request(origin+suffix);
    const target=response.headers.get('location')||'';
    const permanentlyRedirected=response.status===301&&target===ROOT+suffix;
    // The owner opted to defer canonical-host redirects. Keep the
    // recommendation visible without failing verified core indexing.
    report(tag+' redirects to canonical',permanentlyRedirected,
      'status '+response.status+' location='+target,false);
    if(tag==='Production pages.dev alias'){
      const fallbackNoindex=(response.headers.get('x-robots-tag')||'').toLowerCase().includes('noindex');
      report('Legacy pages.dev alias has safe interim noindex or permanent redirect',
        permanentlyRedirected || fallbackNoindex,
        'status '+response.status+' x-robots-tag='+(response.headers.get('x-robots-tag')||''));
    }
  }catch(error){report(tag+' redirects to canonical',false,String(error),false);}
}
console.log('Auditing Number Spinner HTTP release at '+ROOT);
const routes=[...approved.map(path=>({path,indexable:true})),...held.map(path=>({path,indexable:false}))];
for(let i=0;i<routes.length;i+=5){
  await Promise.all(routes.slice(i,i+5).map(({path,indexable})=>checkPage(path,indexable)));
}
try {
  const {response,body}=await request(ROOT+'/this-random-wheel-page-does-not-exist-seo-audit-404/');
  report('Unknown path serves true HTTP 404',response.status===404,'status '+response.status);
  const errorRobots=getMeta(body,'robots').toLowerCase();
  report('Unknown path has noindex',errorRobots.includes('noindex'),'meta='+errorRobots);
  report('Unknown path is not the home page',/page (isn.t here|not found)|404/i.test(body)
    && getCanonical(body).length===0,'canonical='+getCanonical(body).join(','));
}catch(error){report('Unknown path / soft-404 check',false,String(error));}
try {
  const {response,body}=await request(ROOT+'/robots.txt');
  report('robots.txt HTTP',response.status===200,'status '+response.status);
  report('robots.txt crawl permitted',!/^Disallow:\s*\/\s*$/mi.test(body)
    && body.includes('Sitemap: '+ROOT+'/sitemap.xml'));
  report('AI search bots explicitly allowed in robots.txt',
    ['OAI-SearchBot','Claude-SearchBot','PerplexityBot','Googlebot','Bingbot']
      .every(bot=>body.includes('User-agent: '+bot+'\nAllow: /')));
}catch(error){report('robots.txt',false,String(error));}
try{
  const {response,body}=await request(ROOT+'/sitemap.xml');
  const links=[...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
  const expected=approved.map(path=>ROOT+path);
  sitemapLocations=links;sitemapValid=response.status===200&&/<urlset\b/i.test(body)&&links.length===expected.length&&new Set(links).size===links.length&&expected.every(url=>links.includes(url));
  report('Sitemap HTTP',response.status===200,'status '+response.status);
  report('Sitemap whitelist',links.length===expected.length
    && new Set(links).size===links.length&&links.every(url=>expected.includes(url))
    && expected.every(url=>links.includes(url)),'found '+links.length+' URLs');
}catch(error){report('Sitemap',false,String(error));}
try{
  const {response,body}=await request(ROOT+'/llms.txt');
  report('Optional llms.txt HTTP',response.status===200,'status '+response.status);
  report('Optional llms.txt contains only approved tool citations',
    (()=>{const urls=[...body.matchAll(/\]\((https:\/\/numberspinner\.com\/[^)]*)\)/g)].map(m=>m[1]);return urls.length===approved.length&&new Set(urls).size===urls.length&&approved.every(path=>urls.includes(ROOT+path));})());
}catch(error){report('Optional llms.txt fetch',false,String(error));}
await checkRedirect('https://www.'+HOST,'www');
await checkRedirect(PAGE_ALIAS,'Production pages.dev alias');
console.log(JSON.stringify({origin:ROOT,checks:checks.length,passed:checks.filter(x=>x.passed).length,
  failed:failures.length,failures,
  recommendations:recommendations.length,advisories:recommendations},null,2));
try{await mkdir('qa-seo-drift',{recursive:true});await writeFile('qa-seo-drift/seo-live.json',JSON.stringify(liveEvidence(ROOT,approved,seoPages,sitemapLocations,{sitemapValid,failures,expectedRevision:process.env.GITHUB_SHA||null,homeRevision}),null,2)+'\n');}catch(e){console.warn('SEO evidence NOT_RUN: '+e.message);}
if(failures.length)process.exitCode=1;
