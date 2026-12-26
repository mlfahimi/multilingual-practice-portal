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
  const about=document.querySelector('.about'),services=document.querySelector('.services');
  const gallery=document.querySelector('.gallery'),visit=document.querySelector('.visit');
  const cards=[...document.querySelectorAll('.gallery-card')];
  const headings=[...document.querySelectorAll('[data-word-reveal]')].map(el=>({el,words:[...el.querySelectorAll('span')]}));
  const written=new Map();
  let paused=false,enabled=false,pinned=false,pending=false,stickyTop=128,pointer=null;
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  const smooth=n=>{n=clamp(n);return n*n*(3-2*n);};
  const set=(el,key,value)=>{
    if(!el)return;
    el.style.setProperty(key,value);
    if(!written.has(el))written.set(el,new Set());
    written.get(el).add(key);
  };
  const inView=r=>r&&r.bottom>0&&r.top<window.innerHeight;
  const phase=r=>clamp((window.innerHeight-r.top)/(window.innerHeight+r.height));
  function render(){
    pending=false;
    if(!enabled||document.hidden)return;
    // Read geometry before writes. One rAF per event burst; no idle loop,
    // scroll interception, remote library or continuous animation timer.
    const hr=hero.getBoundingClientRect(),sr=story.getBoundingClientRect();
    const sh=pinned?stage.getBoundingClientRect().height:0;
    const ar=about?.getBoundingClientRect(),vr=services?.getBoundingClientRect();
    const gr=gallery?.getBoundingClientRect(),cr=visit?.getBoundingClientRect();
    const titleRects=headings.map(h=>h.el.getBoundingClientRect());
    const height=window.innerHeight,compact=window.innerWidth<651;
    set(root,'--page-progress',String(clamp(window.scrollY/Math.max(1,root.scrollHeight-height))));
    if(inView(hr)){
      const travel=clamp(-hr.top/height,-.3,1.5),strength=compact?.45:1;
      set(hero,'--hero-copy-y',`${travel*40*strength}px`);
      set(hero,'--hero-visual-y',`${travel*-54*strength}px`);
      set(photo,'--hero-scroll',`${travel*20*strength}px`);
      set(photo,'--hero-photo-turn',`${-9+travel*12}deg`);
      set(photo,'--hero-scroll-angle',`${3-travel*6}deg`);
      set(hero,'--hero-orbit-turn',`${travel*32}deg`);
      set(hero,'--hero-medallion-y',`${travel*-70*strength}px`);
      set(hero,'--hero-medallion-turn',`${-12+travel*40}deg`);
      set(hero,'--hero-note-y',`${travel*85*strength}px`);
      set(hero,'--hero-note-turn',`${-4+travel*10}deg`);
      if(pointer&&fine.matches){
        set(visual,'--hero-ry',`${clamp((pointer.x-hr.left)/hr.width-.5,-.5,.5)*13}deg`);
        set(visual,'--hero-rx',`${clamp((pointer.y-hr.top)/hr.height-.5,-.5,.5)*-8}deg`);
      }
    }
    if(inView(ar)){
      const t=phase(ar)-.5,s=compact?.55:1;
      set(about,'--about-photo-y',`${t*-90*s}px`);
      set(about,'--about-photo-turn',`${t*22}deg`);
      set(about,'--about-photo-roll',`${t*-7}deg`);
      set(about,'--about-note-y',`${t*100*s}px`);
      set(about,'--about-note-turn',`${-3+t*12}deg`);
      set(about,'--about-copy-y',`${t*35*s}px`);
    }
    if(inView(vr)){
      const t=phase(vr);
      set(services,'--sculpt-x',`${-25+t*35}deg`);
      set(services,'--sculpt-y',`${-45+t*110}deg`);
      set(services,'--sculpt-z',`${-15+t*30}deg`);
      set(services,'--ring-y',`${45+t*80}deg`);
      set(services,'--ring-x',`${45+t*65}deg`);
    }
    headings.forEach((h,j)=>{
      const r=titleRects[j];if(!inView(r))return;
      const fill=clamp((height*.87-r.top)/(height*.55));
      h.words.forEach((word,i)=>set(word,'--word-lit',`${30+70*clamp(fill*h.words.length-i+.65)}%`));
    });
    if(inView(gr)){
      const t=phase(gr)-.5,s=compact?.6:1;
      cards.forEach((card,i)=>{
        const side=i%2===0?1:-1;
        set(card,'--gallery-y',`${t*side*115*s}px`);
        set(card,'--gallery-rx',`${t*12}deg`);
        set(card,'--gallery-ry',`${t*side*18}deg`);
      });
    }
    if(inView(cr)){
      const t=phase(cr)-.5,s=compact?.5:1;
      set(visit,'--visit-ring-y',`${t*160}px`);
      set(visit,'--hours-y',`${t*-75*s}px`);
      set(visit,'--hours-turn',`${t*12*s}deg`);
    }
    if(pinned&&inView(sr)){
      const progress=clamp((stickyTop-sr.top)/Math.max(1,sr.height-sh));
      const chapter=smooth((progress-.20)/.16)+smooth((progress-.64)/.16);
      const active=Math.round(chapter);
      story.dataset.active=String(active);
      set(story,'--story-progress',String(progress));
      set(story,'--ambient-x',`${(progress-.5)*130}px`);
      set(story,'--ambient-turn',`${progress*50}deg`);
      steps.forEach((step,i)=>{
        const delta=i-chapter,distance=Math.abs(delta);
        step.classList.toggle('is-active',i===active);
        frames[i].classList.toggle('is-active',i===active);
        marks[i].classList.toggle('is-active',i===active);
        set(step,'--copy-opacity',i===active?'1':'0');
        set(step,'--copy-y',`${clamp(delta,-1,1)*45}px`);
        set(frames[i],'--frame-x',`${delta*31}%`);
        set(frames[i],'--frame-y',`${delta*18}%`);
        set(frames[i],'--frame-ry',`${delta*-34}deg`);
        set(frames[i],'--frame-rz',`${delta*9}deg`);
        set(frames[i],'--frame-scale',String(1-Math.min(distance,2)*.18));
        set(frames[i],'--frame-opacity',String(clamp((1-distance)*3)));
        set(frames[i],'--frame-z',String(10-Math.round(distance*3)));
        set(frames[i],'--image-scale',String(1.015+distance*.025));
        set(marks[i],'--chapter-progress',String(clamp(progress*3-i)));
      });
    }
  }
  function requestRender(){if(enabled&&!pending){pending=true;requestAnimationFrame(render);}}
  function clearPointer(){pointer=null;['--hero-rx','--hero-ry'].forEach(key=>visual.style.removeProperty(key));}
  function measure(){
    stickyTop=header.getBoundingClientRect().height+12;
    root.style.setProperty('--story-top',`${stickyTop}px`);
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
  document.addEventListener('load',requestRender,true);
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
