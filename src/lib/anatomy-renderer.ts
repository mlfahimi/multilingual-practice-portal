import {plate,patch,organs} from './anatomy-data';

type Texture=WebGLTexture;
export type AnatomyRenderer={setActive:(active:boolean)=>void;destroy:()=>void};
const directory='/visuals/materials/';
const vertex=`attribute vec2 a_position;
uniform vec2 u_view;uniform vec4 u_box;uniform vec2 u_pivot;uniform vec4 u_motion;
varying vec2 v_uv;
void main(){vec2 p=(a_position-u_pivot)*u_box.zw*u_motion.xy;float c=cos(u_motion.z),s=sin(u_motion.z);p=mat2(c,s,-s,c)*p+u_box.xy+u_pivot*u_box.zw+vec2(0.,u_motion.w);gl_Position=vec4(p/u_view*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);v_uv=a_position;}`;
const fragment=`precision highp float;
uniform sampler2D u_image;uniform sampler2D u_field;
uniform vec4 u_grade;uniform float u_mode;uniform float u_time;
varying vec2 v_uv;
void main(){vec4 tex=texture2D(u_image,v_uv);if(tex.a<.003)discard;
vec3 rgb=tex.rgb;float alpha=tex.a*u_grade.w;
if(u_mode<.5){float l=dot(rgb,vec3(.2126,.7152,.0722));rgb=mix(vec3(l),rgb,u_grade.x);rgb=((rgb-.5)*u_grade.y+.5)*u_grade.z;}
else{vec2 field=texture2D(u_field,v_uv).rg;float y=v_uv.y*2172.;float venous=step(1.5,u_mode);float direction=(y<380.?-1.:1.)*(venous>.5?-1.:1.);float selected=mix(field.r,field.g,venous);if(selected<.008)discard;float duration=mix(.82,1.28,venous);float wave=.28+.72*pow(.5+.5*cos(y*.028-direction*u_time*6.2831853/duration),2.);float pressure=.68+.32*pow(.5+.5*sin(u_time*7.8539816-y*.003),4.);float l=dot(tex.rgb,vec3(.2126,.7152,.0722));rgb=mix(vec3(2.11*l+.14,.58*l+.025,.39*l+.015),vec3(.60*l+.025,1.41*l+.09,1.74*l+.14),venous);
  // Soften the color pulse against the anatomy without changing its timing.
  alpha = selected * wave * mix(pressure, .9, venous) * .70;
}
gl_FragColor=vec4(clamp(rgb,0.,1.),alpha);}`;

// One viewport-sized GPU surface. Mask selection and tissue cropping are baked
// once; there are no live SVG masks, CSS image filters or full-atlas render targets.
export async function createAnatomyRenderer(canvas:HTMLCanvasElement,camera:HTMLDivElement,host:HTMLDivElement):Promise<AnatomyRenderer>{
 const gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false,premultipliedAlpha:true,preserveDrawingBuffer:true});
 if(!gl||gl.getParameter(gl.MAX_TEXTURE_SIZE)<2172)throw Error('GPU unavailable');
 const resources:{textures:Texture[];shaders:WebGLShader[];programs:WebGLProgram[];buffers:WebGLBuffer[]}={textures:[],shaders:[],programs:[],buffers:[]};
 const compile=(type:number,source:string)=>{const shader=gl.createShader(type)!;resources.shaders.push(shader);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error('Anatomy shader could not compile');return shader;};
 const program=gl.createProgram()!;resources.programs.push(program);gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Anatomy shader could not link');gl.useProgram(program);
 const uniforms=Object.fromEntries(['view','box','pivot','motion','grade','mode','time','image','field'].map(name=>[name,gl.getUniformLocation(program,'u_'+name)]));
 const buffer=gl.createBuffer()!;resources.buffers.push(buffer);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,0,1,1,0,1,1]),gl.STATIC_DRAW);const attribute=gl.getAttribLocation(program,'a_position');gl.enableVertexAttribArray(attribute);gl.vertexAttribPointer(attribute,2,gl.FLOAT,false,0,0);
 const load=(url:string)=>new Promise<Texture>((resolve,reject)=>{const image=new Image();image.onload=()=>{const texture=gl.createTexture()!;resources.textures.push(texture);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);resolve(texture);};image.onerror=()=>reject(Error('Anatomy material unavailable'));image.src=url;});
 const tissueData=[{name:'heart',...patch,cx:410,cy:544},...organs];
 let loaded:Texture[];
 try{loaded=await Promise.all(['base.webp',...tissueData.map(o=>o.name+'.webp'),'perfusion.png'].map(n=>load(directory+n)).concat([load(plate.src)]));}catch(error){resources.textures.forEach(t=>gl.deleteTexture(t));throw error;}
 const base=loaded[0],tissues=loaded.slice(1,6),field=loaded[6],source=loaded[7];
 gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1i(uniforms.image,0);gl.uniform1i(uniforms.field,1);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,field);gl.activeTexture(gl.TEXTURE0);
 let running=false,disposed=false,lost=false,frame=0,last=0,elapsed=0,lastDraw=0,lastCameraChange=0,w=innerWidth,h=innerHeight,imageWidth=0,imageHeight=0,y=0,dark=false,opacity=.5;
 const drawQuad=(texture:Texture,box:number[],pivot:number[],motion:number[],alpha:number,mode=0)=>{if(box[1]+box[3]<-40||box[1]>h+40)return;gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform4f(uniforms.box,box[0],box[1],box[2],box[3]);gl.uniform2f(uniforms.pivot,pivot[0],pivot[1]);gl.uniform4f(uniforms.motion,motion[0],motion[1],motion[2],motion[3]);gl.uniform4f(uniforms.grade,dark?1.18:1.12,dark?.62:.61,dark?1.17:1,alpha);gl.uniform1f(uniforms.mode,mode);gl.drawArrays(gl.TRIANGLES,0,6);};
 const render=(now:number)=>{frame=0;if(disposed||lost)return;if(running&&now-lastCameraChange>180&&now-lastDraw<31){frame=requestAnimationFrame(render);return;}lastDraw=now;if(running){if(last)elapsed+=Math.min(100,now-last)/1000;last=now;}gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(uniforms.time,elapsed);const left=(w-imageWidth)/2;const unit=imageWidth/724;const box=[left,y,imageWidth,imageHeight];drawQuad(base,box,[.5,.5],[1,1,0,0],opacity);
  const breath=(1-Math.cos(elapsed*2*Math.PI/4.8))/2;const phase=(elapsed%.8)/.8;const cardiac=Math.exp(-Math.pow((phase-.31)/.085,2));
  tissueData.forEach((o,i)=>{let sx=1,sy=1,rotation=0,dy=0;if(i===0){sx=1.012-.092*cardiac;sy=1.015-.115*cardiac;rotation=-.024*cardiac;}else if(o.name.startsWith('lung')){sx+=.035*breath;sy+=.025*breath;dy=2*breath;}else if(o.name==='liver')dy=o.height*unit*.06*breath;else dy=.16*Math.exp(-Math.pow((phase-.38)/.15,2));drawQuad(tissues[i],[left+o.x*unit,y+o.y*unit,o.width*unit,o.height*unit],[(o.cx-o.x)/o.width,(o.cy-o.y)/o.height],[sx,sy,rotation,dy],opacity+(i===0?.08:0));});
  drawQuad(source,box,[.5,.5],[1,1,0,0],1,1);drawQuad(source,box,[.5,.5],[1,1,0,0],1,2);
  if(running)frame=requestAnimationFrame(render);
 };
 const request=()=>{if(!disposed&&!lost&&!frame)frame=requestAnimationFrame(render);};
 const syncCamera=()=>{y=parseFloat(camera.style.getPropertyValue('--atlas-y'))||0;lastCameraChange=performance.now();request();};
 const resize=()=>{w=innerWidth;h=innerHeight;const scale=Math.min(devicePixelRatio||1,1.25,1440/w,Math.sqrt(950000/(w*h)));canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));gl.viewport(0,0,canvas.width,canvas.height);gl.uniform2f(uniforms.view,w,h);imageWidth=camera.getBoundingClientRect().width;imageHeight=imageWidth*3;opacity=w<=650?.37:w<=900?.41:w>=1900?(dark?.52:.54):(dark?.48:.5);syncCamera();};
 const theme=()=>{dark=document.documentElement.dataset.theme==='dark';resize();};
 const cameraObserver=new MutationObserver(syncCamera);cameraObserver.observe(camera,{attributes:true,attributeFilter:['style']});
 const themeObserver=new MutationObserver(theme);themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 const onLost=(event:Event)=>{event.preventDefault();lost=true;cancelAnimationFrame(frame);frame=0;host.dataset.renderer='static';};canvas.addEventListener('webglcontextlost',onLost);window.addEventListener('resize',resize);theme();host.dataset.renderer='gpu';
 return {setActive(active){running=active;last=0;cancelAnimationFrame(frame);frame=0;request();},destroy(){disposed=true;cancelAnimationFrame(frame);cameraObserver.disconnect();themeObserver.disconnect();window.removeEventListener('resize',resize);canvas.removeEventListener('webglcontextlost',onLost);resources.textures.forEach(t=>gl.deleteTexture(t));resources.buffers.forEach(b=>gl.deleteBuffer(b));resources.programs.forEach(p=>gl.deleteProgram(p));resources.shaders.forEach(s=>gl.deleteShader(s));host.dataset.renderer='static';}};
}
