import {copyFile,mkdir,readdir} from 'node:fs/promises';
import {join} from 'node:path';
const output='dist/font-licenses';
await mkdir(output,{recursive:true});
for(const name of ['dm-sans','plus-jakarta-sans']){
 const dir=join('node_modules','@fontsource-variable',name);
 const files=await readdir(dir);
 const license=files.find(f=>/^(license|ofl)(\.txt|\.md)?$/i.test(f));
 if(!license)throw new Error('Missing font license: '+name);
 await copyFile(join(dir,license),join(output,name+'.txt'));
}
