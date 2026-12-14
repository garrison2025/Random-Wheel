// Shared source/HTTP navigation contract. Layout geometry is checked by Playwright.
const attribute=(tag,key)=>tag?.match(new RegExp('\\b'+key+'=["\\x27]([^"\\x27]*)["\\x27]','i'))?.[1]||'';
const anchors=html=>[...html.matchAll(/<a\b[^>]*>/gi)].map(m=>m[0]);
const byClass=(html,name)=>anchors(html).find(a=>attribute(a,'class').split(/\s+/).includes(name));
export function navigationProblems(html,path){
 const issues=[];
 const de=path.startsWith('/de/'),paired=path==='/'||path==='/de/',yesno=path==='/yes-or-no-wheel/'||path==='/de/ja-nein-generator/';
 const home=de?'/de/':'/';
 const destination=de?(paired?'/':yesno?'/yes-or-no-wheel/':'/tools/'):(yesno?'/de/ja-nein-generator/':'/de/');
 const header=html.match(/<header\b[^>]*>([\s\S]*?)<\/header>/i)?.[1]||'';
 const footer=html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/i)?.[1]||'';
 const nav=header.match(/<nav\b[^>]*class=["']nav-links["'][^>]*>([\s\S]*?)<\/nav>/i)?.[1]||'';
 const locale=header.match(/<nav\b[^>]*id=["']language-nav["'][^>]*>([\s\S]*?)<\/nav>/i)?.[1]||'';
 const expectedMenu=de?['/de/','/de/ja-nein-generator/','/de/namensrad/']:['/random-number-wheel/','/tools/','/#start'];
 const actualMenu=anchors(nav);
 if(JSON.stringify(actualMenu.map(a=>attribute(a,'href')))!==JSON.stringify(expectedMenu))issues.push('Wrong navigation order or missing menu action');
 const active=actualMenu.filter(a=>attribute(a,'aria-current')==='page');
 const expectedActive=de||path==='/random-number-wheel/'||path==='/tools/'?path:null;
 if(expectedActive?(active.length!==1||attribute(active[0],'href')!==expectedActive):active.length!==0)issues.push('Incorrect current page in menu');
 if(!de&&path.startsWith('/random-number-wheel/')&&attribute(actualMenu[0],'data-current-section')!=='true')issues.push('Number picker section not highlighted');
 const choices=anchors(locale),choice=choices[0];
 if(choices.length!==1||attribute(choice,'href')!==destination||attribute(choice,'lang')!==(de?'en':'de')||attribute(choice,'data-language-destination')!==(paired?'alternate':yesno?'manual-tool':'directory'))issues.push('Language link does not match available task or explicit fallback');
 if(paired?!/\bdata-locale-choice(?:[\s=>])/.test(choice||'')||/\bdata-language-fallback(?:[\s=>])/.test(choice||''):/\bdata-locale-choice(?:[\s=>])/.test(choice||'')||!/\bdata-language-fallback(?:[\s=>])/.test(choice||''))issues.push('Language recommendation scope mismatch');
 if(attribute(byClass(header,'brand'),'href')!==home||attribute(byClass(footer,'brand'),'href')!==home)issues.push('Brand links must preserve the current language');
 return issues;
}
