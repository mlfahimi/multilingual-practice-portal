export type CameraStop = { scroll: number; y: number; region: string };
export type AnatomyLandmark = { scroll: number; focus: number; region: string };
export function makeAnatomyStops({imageHeight, viewportHeight, headerHeight, maxScroll, landmarks}: {
  imageHeight:number; viewportHeight:number; headerHeight:number; maxScroll:number; landmarks:AnatomyLandmark[];
}):CameraStop[]{
  const start=headerHeight+12-imageHeight*.004;
  const end=Math.min(start,viewportHeight-32-imageHeight);
  if(maxScroll<=0)return [{scroll:0,y:start,region:'head'}];
  const center=headerHeight+(viewportHeight-headerHeight)*.48;
  const sorted=landmarks.filter(p=>p.scroll>0&&p.scroll<maxScroll).sort((a,b)=>a.scroll-b.scroll);
  const stops:CameraStop[]=[{scroll:0,y:start,region:'head'}];
  for(const p of sorted){
    if(p.scroll-stops.at(-1)!.scroll<1)continue;
    const y=Math.max(end,Math.min(stops.at(-1)!.y,center-p.focus*imageHeight));
    stops.push({scroll:p.scroll,y,region:p.region});
  }
  stops.push({scroll:maxScroll,y:end,region:'feet'});
  return stops;
}
export function anatomyCameraAt(stops:CameraStop[],scroll:number):{y:number;region:string}{
  if(stops.length===0)return {y:0,region:'head'};
  if(scroll<=stops[0].scroll)return {y:stops[0].y,region:stops[0].region};
  for(let i=1;i<stops.length;i++){
    const a=stops[i-1],b=stops[i];
    if(scroll<=b.scroll){
      const p=(scroll-a.scroll)/(b.scroll-a.scroll);
      return {y:a.y+(b.y-a.y)*p,region:p<.5?a.region:b.region};
    }
  }
  const last=stops.at(-1)!;return {y:last.y,region:last.region};
}
