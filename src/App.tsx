import { useEffect, useState } from 'react';
import { MotionConfig, motion, useReducedMotion } from 'motion/react';
import { animate, inView } from 'motion';
import { UrologyPaths } from './components/ui/urology-paths';
import './redesign.css';
import './anatomy.css';
import './glass.css';
type Page = {title:string;description:string;body:string};
const parts=location.pathname.split('/').filter(Boolean);
const lang=['de','en','fa'].includes(parts[0])?parts[0]:'de';
const kind=parts[1]==='impressum.html'?'impressum':parts[1]==='datenschutz.html'?'datenschutz':'index';

function Background(){
  const reduced=useReducedMotion();
  const [active,setActive]=useState(false);
  useEffect(()=>{
    const sync=()=>setActive(document.documentElement.classList.contains('experience-on')&&!document.hidden);
    const observer=new MutationObserver(sync);
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
    document.addEventListener('visibilitychange',sync);sync();
    return()=>{observer.disconnect();document.removeEventListener('visibilitychange',sync);};
  },[]);
  const move=active&&!reduced;
  return <div className="motion-background" aria-hidden="true">
    <UrologyPaths active={move}/>
    <motion.div className="ambient-haze" animate={move?{x:[-45,65,-45],y:[30,-45,30],scale:[.95,1.12,.95]}:{x:0,y:0,scale:1}} transition={move?{duration:9,repeat:Infinity,ease:'easeInOut'}:{duration:0}}/>
    <div className="reading-shade"/>
  </div>;
}
function loadScript(src:string){return new Promise<void>((resolve,reject)=>{
  const el=document.createElement('script');el.src=src;el.onload=()=>resolve();el.onerror=reject;document.body.append(el);
});}
export default function App(){
  const [page,setPage]=useState<Page|null>(null);
  const [error,setError]=useState(false);
  useEffect(()=>{
    document.documentElement.lang=lang;document.documentElement.dir=lang==='fa'?'rtl':'ltr';
    document.body.dataset.page=kind==='index'?'home':kind;document.body.id='top';
    fetch(`/content/${lang}/${kind}.json?v=7.7.20261223-3`).then(r=>{if(!r.ok)throw Error('Content unavailable');return r.json();}).then(setPage).catch(()=>setError(true));
  },[]);
  useEffect(()=>{
    if(!page)return;
    document.title=page.title;
    document.querySelector('meta[name=description]')?.setAttribute('content',page.description);
    let disposed=false;let revealStop:undefined|(()=>void);
    const reveals=new Set<ReturnType<typeof animate>>();
    let observer:MutationObserver|undefined;
    (async()=>{
      await loadScript('/legacy/app.js?v=7.7');if(kind==='index')await loadScript('/motion-fast.js?v=7.7.20261223-2');await loadScript('/legacy/consent.js?v=3');
      if(disposed)return;
      if(location.hash){
        let id=location.hash.slice(1);
        try { id=decodeURIComponent(id); } catch { /* Treat a malformed fragment as a literal ID. */ }
        document.getElementById(id)?.scrollIntoView({behavior:'instant',block:'start'});
      }
      if(kind!=='index')return;
      const motionEnabled=()=>document.documentElement.classList.contains('experience-on');
      const items=document.querySelectorAll<HTMLElement>('.about-heading,.section-heading>div,.section-heading>p,.about-copy>p,.conditions-intro>h2,.gallery-image,.visit-copy>h2,.faq>h2');
      // Only animate new content at the lower edge. Restored positions, direct
      // links and keyboard navigation should be readable on their first frame.
      revealStop=inView(items,(el,entry)=>{
        if(!motionEnabled() || document.hidden || entry.boundingClientRect.top<window.innerHeight*.84)return;
        if(el.matches(':focus-within') || el.closest(':focus, :target'))return;
        const reveal=animate(el,{opacity:[.76,1],y:[12,0]},{duration:.52,ease:[.2,.7,.25,1]});
        reveals.add(reveal);
        reveal.finished.then(()=>reveals.delete(reveal));
      });
      observer=new MutationObserver(()=>{
        if(!motionEnabled())reveals.forEach(reveal=>reveal.complete());
      });
      observer.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
    })().catch(()=>setError(true));
    return()=>{disposed=true;revealStop?.();reveals.forEach(reveal=>reveal.stop());observer?.disconnect();};
  },[page]);
  return <MotionConfig reducedMotion="user">
    {kind==='index'&&<Background/>}
    {page?<div className="site-content" dangerouslySetInnerHTML={{__html:page.body}}/>:<main className="load-state"><img src="/assets/logo.svg" width="90" height="90" alt="Urologie Musterstadt"/><p>{error?'The page could not be loaded. Please reload.':'Urologie Musterstadt'}</p></main>}
    {error&&page&&<p role="alert" className="load-state">Please reload to restore the website controls.</p>}
  </MotionConfig>;
}
