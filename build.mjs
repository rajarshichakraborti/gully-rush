// The whole garage and race engine load in the first document response.
// Music, artwork and online modes are optional, loaded independently.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, readdirSync, unlinkSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { Script } from 'node:vm';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const src=file=>readFileSync('src/'+file,'utf8').replace(/\r\n?/g,'\n');
const digest=content=>"'sha256-"+createHash('sha256').update(content).digest('base64')+"'";
const read=(list,ext)=>list.map(file=>{
  if(!/^[\w.-]+$/.test(file)||!file.endsWith(ext))throw Error('Invalid boot asset '+file);
  const body=src(file);
  if(/<\/(?:script|style)/i.test(body))throw Error('Unsafe inline boundary in '+file);
  return body
});
const withInstall=page=>src(page).replace('<!--install-sheet-->',()=>src('install.html'));
let html=withInstall('index.html');
const styles=[...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(m=>m[1]);
const scripts=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]);
if(scripts.shift()!=='boot.js'||scripts.at(-1)!=='game.js'||styles.length<1)throw Error('Unexpected startup order');
const css=read(styles,'.css').join('\n');
const boot=src('boot.js');
// An announcer line goes live only after being listed, captioned and trimmed.
const pack={},audioFiles=new Map();
const manifest='src/announcer/release.json';
if(existsSync(manifest)){
  const data=JSON.parse(src('announcer/release.json'));
  for(const [slot,caption] of Object.entries(data)){
    if(!['nitro','jump','pass','police','win','horn'].includes(slot)||typeof caption!=='string'||!caption.trim()||caption.length>96)
      throw Error('Invalid announcer cue');
    const audio=readFileSync('src/announcer/'+slot+'.mp3');
    if(audio.length<250||audio.length>400000)throw Error('Trim announcer audio to a short line');
    const url='call-'+createHash('sha256').update(audio).digest('hex').slice(0,16)+'.mp3';
    pack[slot]={url:'/'+url,caption:caption.trim()};audioFiles.set(url,audio)
  }
}
const js=read(scripts,'.js').join('\n;\n').replace('/*compiled-announcer*/{}',()=>JSON.stringify(pack).replaceAll('<','\\u003c'));
new Script(boot);new Script(js);
const policy=s=>s.replace("script-src 'self'","script-src 'self' "+digest(boot)+' '+digest(js))
  .replace("style-src 'self'","style-src 'self' "+digest(css));
const logo='data:image/svg+xml;base64,'+Buffer.from(src('logo.svg')).toString('base64');
html=policy(html).replaceAll('src="logo.svg"','src="'+logo+'"')
  .replace(/<link rel="stylesheet" href="[^"]+">/g,'')
  .replace('</head>',()=>'<style>'+css+'</style>\n</head>')
  .replace('<script src="boot.js"></script>',()=>'<script>'+boot+'</script>')
  .replace(/<script src="[^"]+"><\/script>/g,'')
  .replace('</body>',()=>'<script>'+js+'</script>\n</body>');
const cupJS=read(['citycup.js','install.js'],'.js').join('\n;\n'),cupCSS=read(['citycup.css','install.css'],'.css').join('\n');
new Script(cupJS);
const headers=policy(src('_headers')).replace("script-src 'self'","script-src 'self' "+digest(cupJS))
  .replace("style-src 'self'","style-src 'self' "+digest(cupCSS));
for(const [,tag,body] of html.matchAll(/<(style|script)>([\s\S]*?)<\/\1>/g)){
  if(!headers.includes(digest(body))||!html.slice(0,2400).includes(digest(body)))throw Error('Missing CSP for '+tag);
}
if(html.includes('<script src=')||html.includes('rel="stylesheet"'))throw Error('Unexpected network dependency');
mkdirSync('public',{recursive:true});
for(const file of readdirSync('public'))if(/^call-[a-f0-9]{16}\.mp3$/.test(file)&&!audioFiles.has(file))unlinkSync('public/'+file);
for(const [name,audio] of audioFiles)writeFileSync('public/'+name,audio);
const landscapes=['fronts','port','panorama','grove','clouds'].map(k=>'gr-'+k+'.webp').concat(['el-drift.mp3','el-nitro.mp3','el-engine.mp3']);
for(const file of [...landscapes,'blr.webp','del.webp','kolkata-city.webp','three-license.txt','drive-v100.mp3'])copyFileSync('src/'+file,'public/'+file);
// Provide unfurlers and search engines with the challenge before JS starts.
const base='https://gully-rush-india.netlify.app/';
const pages=[
  ['india','Gully Rush · Indian street racing game','Race across 30 tracks in four Indian cities. Pick a bike, auto or bus and challenge friends to beat your time. Free to play in your browser.','An auto racing over a bridge in Gully Rush'],
  ['blr','Bengaluru in 60 seconds? · Gully Rush','Race a Splendor from Indiranagar to Koramangala. Can you cover 5.60 km in under a minute? Play free and send a friend your time.','A Splendor taking on the Bengaluru 60-second challenge'],
  ['kol','Kolkata in 60 seconds? · Gully Rush','Dada, ektu chapun! Race an auto through the 5.32 km North Kolkata Food Run in under a minute. Play free and challenge a friend.','Autos racing through North Kolkata in Gully Rush'],
  ['mum','Mumbai in 60 seconds? · Gully Rush','Take a stunt taxi over the Sea Link. Can you cover 5.43 km from Bandra to Worli in under a minute? Race for Mumbai and challenge a friend.','Stunt taxis racing across Mumbai in Gully Rush'],
  ['del','Delhi in 60 seconds? · Gully Rush','Power an electric bike from Munirka to Chirag Dilli. Finish the 5.47 km sprint in under a minute and race for Delhi. No sign-in.','Electric bikes racing through Delhi in Gully Rush']
];
const entries=[];
for(const [code,title,description,alt] of pages){
  const folder=code==='india'?'':code+'/';
  const url=base+folder,image=base+'rush-'+code+'.jpg';
  const tags={ 'og:site_name':'Gully Rush','og:type':'website','og:title':title,'og:description':description,
    'og:url':url,'og:image':image,'og:image:alt':alt,'og:image:width':'1200','og:image:height':'630',
    'twitter:card':'summary_large_image','twitter:title':title,'twitter:description':description,'twitter:image':image,'twitter:image:alt':alt };
  const meta=Object.entries(tags).map(([k,v])=>'<meta '+(k.startsWith('og:')?'property':'name')+'="'+k+'" content="'+v+'">').join('\n');
  const page=html.replace('<html lang="en">',folder?'<html lang="en" data-challenge="'+code+'">':'<html lang="en">')
    .replace(/<title>.*?<\/title>/,()=>'<title>'+title+'</title>')
    .replace(/<meta name="description"[^>]+>/,()=>'<meta name="description" content="'+description+'">\n<link rel="canonical" href="'+url+'">\n'+meta);
  mkdirSync('public/'+folder,{recursive:true});
  writeFileSync('public/'+folder+'index.html',page);
  for(const name of ['rush-'+code+'.jpg',...(folder?['race-'+code+'.jpg']:[])])copyFileSync('src/'+name,'public/'+name);
  entries.push('<url><loc>'+url+'</loc></url>');
}
const cup=withInstall('citycup.html').replace('src="logo.svg"','src="'+logo+'"')
  .replace('<style>/*cup*/</style>',()=>'<style>'+cupCSS+'</style>')
  .replace('<script>/*cup*/</script>',()=>'<script>'+cupJS+'</script>');
for(const body of [cupJS,cupCSS])if(!cup.includes(body)||!headers.includes(digest(body)))throw Error('City Cup policy mismatch');
mkdirSync('public/race',{recursive:true});
writeFileSync('public/race/index.html',cup);
entries.push('<url><loc>'+base+'race/</loc></url>');
writeFileSync('public/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+entries.join('\n')+'\n</urlset>\n');
writeFileSync('public/robots.txt','User-agent: *\nDisallow: /.netlify/\nSitemap: '+base+'sitemap.xml\n');
writeFileSync('public/_headers',headers);
console.log('Single-request startup. Gzipped HTML size:',gzipSync(html).length);
// Only include files available to a signed-out player. Keep each release
// isolated, including worker and security header changes.
mkdirSync('public/app-icons',{recursive:true});
const iconFiles=['icon-192.png','icon-512.png','maskable-512.png','apple-touch-icon.png'].map(name=>'app-icons/'+name);
for(const name of ['manifest.webmanifest',...iconFiles])copyFileSync('src/'+name,'public/'+name);
copyFileSync('src/app-icons/favicon.ico','public/favicon.ico');
const files=['/','/race/','/blr/','/kol/','/mum/','/del/',...['manifest.webmanifest','favicon.ico',...iconFiles,...landscapes,
  'blr.webp','del.webp','kolkata-city.webp','race-blr.jpg','race-kol.jpg','race-mum.jpg','race-del.jpg','drive-v100.mp3',...audioFiles.keys()].map(s=>'/'+s)];
const template=src('sw.js');
const version=createHash('sha256').update(template).update(headers);
for(const path of files){
  const bytes=readFileSync('public'+path+(path.endsWith('/')?'index.html':''));
  if(!bytes.length)throw Error('Empty offline file '+path);
  version.update(path).update(bytes);
}
const hash=version.digest('hex').slice(0,16);
const sw=template.replace('__CACHE_VERSION__',hash).replace('__PRECACHE__',JSON.stringify(files));
new Script(sw);
writeFileSync('public/sw.js',sw);
console.log('Offline release',hash,files.length,'files');
