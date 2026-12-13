// Convert already-observed approved routes, without further HTTP requests.
export function liveEvidence(origin,approved,pages,locations,{sitemapValid=false,failures=[],expectedRevision=null,homeRevision=null}={}){
 const listed=new Set(locations);
 const observations=pages.map(p=>({...p,sitemap_listed:listed.has(origin+p.route)?true:sitemapValid?false:null}));
 const complete=observations.length===approved.length&&new Set(observations.map(p=>p.route)).size===approved.length&&observations.every(p=>approved.includes(p.route)&&p.http_status===200&&p.final_url===origin+p.route&&p.canonical?.length===1&&p.canonical[0]===origin+p.route&&p.robots_meta?.length&&!p.robots_meta.some(v=>/\bnoindex\b/i.test(v))&&p.sitemap_listed===true);
 return {kind:'seo-live',production:origin,status:failures.length?'FAIL':complete&&sitemapValid&&expectedRevision&&homeRevision===expectedRevision?'PASS':'PARTIAL',pages:observations,scope:'Existing full approved-route HTTP audit; homepage revision marker; held routes excluded; not actual indexing'};
}
