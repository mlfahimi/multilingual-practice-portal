// Optimized presentation runtime; the original legacy/motion.js is retained for provenance.
(() => {
  'use strict';
  const root=document.documentElement, story=document.querySelector('[data-story]');
  if(!story)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const roomy=matchMedia('(min-width: 901px) and (min-height: 600px), (min-width: 360px) and (min-height: 740px)');
  const fine=matchMedia('(hover: hover) and (pointer: fine)');
  const buttons=[...document.querySelectorAll('[data-motion-toggle]')];
  const stage=story.querySelector('.story-stage');
  const steps=[...story.querySelectorAll('[data-story-step]')];
  const frames=[...story.querySelectorAll('.story-frame')];
  const marks=[...story.querySelectorAll('.story-progress>span')];
  const header=document.querySelector('.header'),hero=document.querySelector('.hero');
  const visual=document.querySelector('.hero-visual'),photo=document.querySelector('.hero-photo');
  const about=document.querySelector('.about'),visit=document.querySelector('.visit');
  const headings=[...document.querySelectorAll('[data-word-reveal]')].map(el=>({el,words:[...el.querySelectorAll('span')]}));
  const written=new Map();
  const geometry=new Map();
  const progressBar=document.querySelector('.page-progress');
  let maxScroll=1,stageHeight=0;
  const rect=el=>{const r=geometry.get(el);if(!r)return null;const top=r.top-window.scrollY;return {...r,top,bottom:top+r.height};};
  let paused=false,enabled=false,pinned=false,pending=false,stickyTop=128,pointer=null;
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  const smooth=n=>{n=clamp(n);return n*n*(3-2*n);};
  const set=(el,key,value)=>{
    if(!el)return;
    if(el.style.getPropertyValue(key)===value)return;
    el.style.setProperty(key,value);
    if(!written.has(el))written.set(el,new Set());
    written.get(el).add(key);
  };
  const inView=r=>r&&r.bottom>0&&r.top<window.innerHeight;
  const phase=r=>clamp((window.innerHeight-r.top)/(window.innerHeight+r.height));
  function renderStory(progress) {
    // Keep the text, photograph and progress bar on the same chapter boundaries.
    const position=progress*steps.length;
    const active=Math.min(Math.floor(position),steps.length-1);
    if(story.dataset.active!==String(active)){
      story.dataset.active=String(active);
      steps.forEach((step,i)=>{
        const selected=i===active;
        step.classList.toggle('is-active',selected);
        frames[i].classList.toggle('is-active',selected);
        marks[i].classList.toggle('is-active',selected);
        set(step,'--copy-opacity',selected?'1':'0');
        set(frames[i],'--frame-opacity',selected?'1':'0');
      });
    }
    // Let the CSS crossfade finish even when scrolling stops on a boundary.
    // Only the gentle zoom and reading progress track the scroll continuously.
    frames.forEach((frame,i)=>{
      const local=position-i;
      set(frame,'--image-scale',String(1.035-.035*smooth(local)));
      set(marks[i],'--chapter-progress',String(clamp(local)));
    });
  }
  function render(){
    pending=false;
    if(!enabled||document.hidden)return;
    // Use geometry cached on layout changes; no synchronous layout in a scroll frame.
    // One rAF per event burst; no idle loop,
    // scroll interception, remote library or continuous animation timer.
    const hr=rect(hero),sr=rect(story);
    const sh=pinned?stageHeight:0;
    const ar=rect(about),cr=rect(visit);
    const titleRects=headings.map(h=>rect(h.el));
    const height=window.innerHeight,compact=window.innerWidth<651;
    set(progressBar,'--page-progress',String(clamp(window.scrollY/maxScroll)));
    if(inView(hr)){
      const travel=clamp(-hr.top/height),strength=compact?.45:1;
      set(hero,'--hero-visual-y',`${travel*-24*strength}px`);
      set(photo,'--hero-photo-turn',`${-1.6+travel*1.6}deg`);
      set(photo,'--hero-scroll-angle',`${.45-travel*.45}deg`);
      if(pointer&&fine.matches){
        set(visual,'--hero-ry',`${clamp((pointer.x-hr.left)/hr.width-.5,-.5,.5)*4}deg`);
        set(visual,'--hero-rx',`${clamp((pointer.y-hr.top)/hr.height-.5,-.5,.5)*-3}deg`);
      }
    }
    if(inView(ar)){
      const t=phase(ar)-.5,s=compact?.55:1;
      set(about,'--about-photo-y',`${t*-36*s}px`);
      set(about,'--about-photo-turn',`${t*5*s}deg`);
    }
    headings.forEach((h,j)=>{
      const r=titleRects[j];if(!inView(r))return;
      const fill=clamp((height*.87-r.top)/(height*.55));
      h.words.forEach((word,i)=>set(word,'--word-lit',`${65+35*clamp(fill*h.words.length-i+.65)}%`));
    });
    if(inView(cr)){
      const t=phase(cr)-.5,s=compact?.5:1;
      set(visit,'--hours-y',`${t*-24*s}px`);
    }
    if(pinned&&inView(sr)){
      const progress=clamp((stickyTop-sr.top)/Math.max(1,sr.height-sh));
      renderStory(progress);
    }
  }
  function requestRender(){if(enabled&&!pending){pending=true;requestAnimationFrame(render);}}
  function clearPointer(){pointer=null;['--hero-rx','--hero-ry'].forEach(key=>visual.style.removeProperty(key));}
  function measure(){
    stickyTop=header.getBoundingClientRect().height+12;
    root.style.setProperty('--story-top',`${stickyTop}px`);
    const nodes=[hero,story,about,visit,...headings.map(h=>h.el)].filter(Boolean);
    const scroll=window.scrollY;
    nodes.forEach(el=>{const r=el.getBoundingClientRect();geometry.set(el,{top:r.top+scroll,left:r.left,width:r.width,height:r.height});});
    maxScroll=Math.max(1,root.scrollHeight-window.innerHeight);
    stageHeight=stage.getBoundingClientRect().height;
    requestRender();
  }
  function configure(){
    enabled=!reduced.matches&&!paused;
    pinned=enabled&&roomy.matches;
    root.classList.toggle('experience-on',enabled);
    root.classList.toggle('motion-on',pinned);
    root.classList.toggle('motion-paused',paused);
    buttons.forEach(button=>{
      button.hidden=reduced.matches;
      const label=paused?button.dataset.resume:button.dataset.pause;
      button.setAttribute('aria-pressed',String(paused));
      button.setAttribute('aria-label',label);
      button.title=label;
      const symbol=button.querySelector('.motion-symbol');
      if(symbol)symbol.textContent=paused?'▷':'Ⅱ';else button.textContent=label;
    });
    if(!enabled){
      clearPointer();
      written.forEach((keys,el)=>keys.forEach(key=>el.style.removeProperty(key)));
      written.clear();
    }
    if(!pinned)delete story.dataset.active;
    measure();
  }
  buttons.forEach(button=>button.addEventListener('click',()=>{
    const r=story.getBoundingClientRect(),wasWithin=pinned&&r.top<stickyTop&&r.bottom>window.innerHeight;
    paused=!paused;configure();
    if(wasWithin)stage.scrollIntoView({block:'start',behavior:'instant'});
  }));
  reduced.addEventListener('change',configure);
  roomy.addEventListener('change',configure);
  fine.addEventListener('change',clearPointer);
  window.addEventListener('scroll',requestRender,{passive:true});
  window.addEventListener('resize',measure,{passive:true});
  document.addEventListener('visibilitychange',requestRender);
  document.addEventListener('toggle',measure,true);
  document.addEventListener('load',measure,true);
  new ResizeObserver(measure).observe(document.body);
  document.fonts?.ready.then(measure);
  hero.addEventListener('pointermove',event=>{
    if(!enabled||!fine.matches||event.pointerType==='touch')return;
    pointer={x:event.clientX,y:event.clientY};requestRender();
  },{passive:true});
  hero.addEventListener('pointerleave',clearPointer);
  // Light reflection only: the actual click target never moves away.
  document.querySelectorAll('.hero-actions .button,.header-cta').forEach(button=>{
    button.addEventListener('pointermove',event=>{
      if(!enabled||!fine.matches||event.pointerType==='touch')return;
      const r=button.getBoundingClientRect();
      set(button,'--pointer-light',`${clamp((event.clientX-r.left)/r.width)*100}%`);
    },{passive:true});
    button.addEventListener('pointerleave',()=>button.style.removeProperty('--pointer-light'));
  });
  configure();
})();
