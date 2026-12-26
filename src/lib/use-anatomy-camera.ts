import { useEffect, useRef } from 'react';
import { anatomyCameraAt, makeAnatomyStops, type CameraStop } from './anatomy-camera';

// Native scroll drives one backdrop transform. Geometry is refreshed only when
// layout changes; there is no wheel interception or per-frame React render.
export function useAnatomyCamera(active:boolean,imageRatio:number){
  const ref=useRef<HTMLDivElement>(null);
  const initialized=useRef(false);
  useEffect(()=>{
    const el=ref.current;if(!el)return;
    let frame=0,dirty=true,disposed=false;
    let stops:CameraStop[]=[];
    let imageHeight=0,viewportHeight=innerHeight;
    const bands=[...el.querySelectorAll<SVGSVGElement>('[data-band-start]')].map(node=>({node,start:Number(node.dataset.bandStart),end:Number(node.dataset.bandEnd)}));
    const chapters:[string,number,string][]=[
      ['#doctor',.14,'neck'],['#services',.245,'chest'],
      ['#conditions',.36,'abdomen'],['#practice',.56,'thighs'],
      ['#contact',.77,'calves'],['#directions',.91,'ankles'],['.faq',.97,'feet'],
    ];
    const draw=()=>{
      frame=0;
      if(dirty){
        const header=document.querySelector('.header')?.getBoundingClientRect().height??80;
        const maxScroll=Math.max(0,document.documentElement.scrollHeight-innerHeight);
        const landmarks=chapters.flatMap(([selector,focus,region])=>{
          const chapter=document.querySelector(selector);
          return chapter?[{scroll:chapter.getBoundingClientRect().top+scrollY-header-24,focus,region}]:[];
        });
        imageHeight=el.getBoundingClientRect().width*imageRatio;
        viewportHeight=innerHeight;
        stops=makeAnatomyStops({imageHeight,viewportHeight,headerHeight:header,maxScroll,landmarks});
        dirty=false;
      }
      const moving=active&&document.documentElement.classList.contains('experience-on')&&!document.hidden;
      if(!moving&&initialized.current)return;
      const camera=anatomyCameraAt(stops,scrollY);
      el.style.setProperty('--atlas-y',`${camera.y.toFixed(2)}px`);
      el.dataset.region=camera.region;
      const visibleTop=-camera.y/imageHeight-.015,visibleBottom=(viewportHeight-camera.y)/imageHeight+.015;
      bands.forEach(band=>{const visibility=band.end<visibleTop||band.start>visibleBottom?'hidden':'visible';if(band.node.style.visibility!==visibility)band.node.style.visibility=visibility;});
      initialized.current=true;
    };
    const request=()=>{if(!disposed&&!frame)frame=requestAnimationFrame(draw);};
    const measure=()=>{dirty=true;request();};
    const observer=new ResizeObserver(measure);
    observer.observe(document.body);
    window.addEventListener('scroll',request,{passive:true});
    window.addEventListener('resize',measure);
    document.fonts.ready.then(measure);
    measure();
    return()=>{disposed=true;cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('scroll',request);window.removeEventListener('resize',measure);};
  },[active,imageRatio]);
  return ref;
}
