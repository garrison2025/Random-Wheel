// Browser-only helper. No network, redirect, geolocation, cookies or tracking.
// Use only published same-task alternate links rendered by the approved route compiler.
export const preferenceVersion='1.3.0';
export const preferenceKey='site-language-preference-v1';
function canonical(value){
 try{return typeof value==='string'?Intl.getCanonicalLocales(value)[0]||null:null}catch{return null}
}
function validPath(path){
 if(typeof path!=='string'||!path.startsWith('/')||/%(?:2f|5c|2e|00)/i.test(path))return false;
 try{return /^\/(?:[\p{L}\p{N}_-]+\/)*$/u.test(decodeURIComponent(path))}catch{return false}
}
function validRoutes(routes){
 const out=new Map();
 for(const r of routes||[]){
  const lang=canonical(r.lang);
  if(!lang||!validPath(r.path)||out.has(lang))continue;
  out.set(lang,{lang,path:r.path});
 }
 return out;
}
export function preferredRoute(languages,routes){
 const available=validRoutes(routes);
 for(const raw of languages||[]){
  const lang=canonical(raw);if(!lang)continue;
  if(available.has(lang))return available.get(lang);
  const locale=new Intl.Locale(lang);
  const script=locale.script;
  if(script&&available.has(locale.language+'-'+script))return available.get(locale.language+'-'+script);
  // Do not infer a country-specific or different-script tool from a generic preference.
  if(!script&&available.has(locale.language))return available.get(locale.language);
 }
 return null;
}
export function recommendLanguage({current,primary,routes,browserLanguages=[],preference=null}){
 current=canonical(current);primary=canonical(primary);
 const available=validRoutes(routes);
 if(!current||current!==primary||!available.has(current)||available.size<2)return null;
 // An explicit manual choice overrides browser preferences. Never redirect.
 const saved=canonical(preference);
 const target=saved?available.get(saved):preferredRoute(browserLanguages,[...available.values()]);
 if(!target||target.lang===current)return null;
 return target;
}
export function readPreference(storage){
 try{return canonical(storage?.getItem(preferenceKey))}catch{return null}
}
export function writePreference(storage,lang){
 const value=canonical(lang);if(!value)return false;
 try{if(!storage)return false;storage.setItem(preferenceKey,value);return true}catch{return false}
}
// Mount after the existing header is rendered. The supplied notice is non-modal and hidden initially.
// It contains [data-locale-message], [data-locale-accept] (a real link), [data-locale-dismiss] (a button).
// messages[targetLang] = {message,accept,dismiss}; natural language text provided by the site.
export function mountLanguagePreference({primary,navigation,notice,messages={},browser=globalThis}){
 if(!navigation)return null;
 const current=canonical(browser.document?.documentElement?.lang);
 if(!current)return null;
 let storage;try{storage=browser.localStorage}catch{}
 const links=[...navigation.querySelectorAll('a[data-locale-choice][href][lang]')];
 const routes=[{lang:current,path:browser.location?.pathname}];
 for(const link of links){
  const lang=canonical(link.getAttribute('lang')),path=link.getAttribute('href');
  if(lang&&validRoutes([{lang,path}]).has(lang)){
   routes.push({lang,path});
   link.addEventListener('click',()=>writePreference(storage,lang));
  }
 }
 if(!notice)return null;
 notice.hidden=true;
 const target=recommendLanguage({current,primary,routes,
  browserLanguages:browser.navigator?.languages?.length?browser.navigator.languages:[browser.navigator?.language],
  preference:readPreference(storage)});
 if(!target)return null;
 const copy=Object.hasOwn(messages,target.lang)?messages[target.lang]:null;
 if(!copy||!['message','accept','dismiss'].every(k=>typeof copy[k]==='string'&&copy[k].trim()))return null;
 const message=notice.querySelector('[data-locale-message]'),accept=notice.querySelector('[data-locale-accept]'),dismiss=notice.querySelector('[data-locale-dismiss]');
 if(!message||!accept||!dismiss)return null;
 notice.lang=target.lang;notice.dir=new Intl.Locale(target.lang).textInfo?.direction||'auto';
 message.textContent=copy.message;accept.textContent=copy.accept;dismiss.textContent=copy.dismiss;
 accept.setAttribute('href',target.path);accept.setAttribute('lang',target.lang);
 accept.addEventListener('click',()=>{writePreference(storage,target.lang);notice.hidden=true});
 dismiss.addEventListener('click',()=>{writePreference(storage,current);notice.hidden=true;navigation.querySelector('[aria-current="page"]')?.focus?.()});
 notice.hidden=false;
 return target;
}
