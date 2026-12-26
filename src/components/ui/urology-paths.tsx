import {useEffect,useRef} from 'react';
import {useAnatomyCamera} from '../../lib/use-anatomy-camera';
import {createAnatomyRenderer,type AnatomyRenderer} from '../../lib/anatomy-renderer';
import {plate} from '../../lib/anatomy-data';

export function UrologyPaths({active}:{active:boolean}){
 const camera=useAnatomyCamera(active,3),host=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),renderer=useRef<AnatomyRenderer|null>(null),activeRef=useRef(active);
 activeRef.current=active;
 useEffect(()=>{
  let disposed=false;
  if(!canvas.current||!camera.current||!host.current)return;
  const container=host.current;
  createAnatomyRenderer(canvas.current,camera.current,container).then(value=>{if(disposed){value.destroy();return;}renderer.current=value;value.setActive(activeRef.current);}).catch(()=>{container.dataset.renderer='static';});
  return()=>{disposed=true;renderer.current?.destroy();renderer.current=null;};
 },[camera]);
 useEffect(()=>{renderer.current?.setActive(active);},[active]);
 return <div ref={host} className="living-anatomy atlas-anatomy" data-active={active} data-renderer="static" aria-hidden="true">
  <div className="atlas-position" ref={camera}><img className="atlas-plate" src={plate.src} width={plate.width} height={plate.height} alt="" decoding="async" draggable="false"/></div>
  <canvas ref={canvas} className="atlas-canvas"/>
 </div>;
}
