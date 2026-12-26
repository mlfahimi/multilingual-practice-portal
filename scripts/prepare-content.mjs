import { releaseLinks } from './release-links.mjs';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
execFileSync(process.execPath,['content/build.mjs'],{stdio:'inherit'});
for(const lang of ['de','en','fa']){
  await mkdir(`public/content/${lang}`,{recursive:true});
  for(const page of ['index','impressum','datenschutz']){
    const html=await readFile(`public/content-html/${lang}/${page}.html`,'utf8');
    const body=releaseLinks(html.match(/<body[^>]*>([\s\S]*)<\/body>/)[1],lang,page);
    await writeFile(`public/content/${lang}/${page}.json`,JSON.stringify({title:html.match(/<title>(.*?)<\/title>/)[1],description:html.match(/name="description" content="([^"]*)"/)[1],body}));
  }
}
await rm('public/content-html',{recursive:true});
