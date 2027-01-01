import {WebGPURenderer, QuadMesh, MeshBasicNodeMaterial, RenderTarget, wgslFn, screenCoordinate} from './three.webgpu.min.js';
const integrate=wgslFn(`
fn integrate(pixel: vec2<f32>) -> vec4<f32> {
 let uv = pixel / 64.0;
 let v = uv.x;
 let alpha = uv.y*uv.y;
 let k = alpha*0.5;
 var acc = vec4f(0.);
 for(var i=0u; i<128u; i++){
   let t = (f32(i)+0.5)/128.;
   let angle = 6.2831853*fract(f32(i)*0.618033989);
   let d = vec2f(cos(angle),sin(angle));
   let hz = sqrt((1.-t)/(1.+(alpha*alpha-1.)*t));
   let hx = d.x*sqrt(max(0.,1.-hz*hz));
   let vh = saturate(sqrt(1.-v*v)*hx+v*hz);
   let nl = max(0.,2.*vh*hz-v);
   let vis = nl*vh/((nl*(1.-k)+k)*(v*(1.-k)+k)*hz);
   let fc = pow(1.-vh,5.);
   let sampleXY = (vec2f(f32(i%16u),f32(i/16u))+0.5)/vec2f(16.,8.)-0.5;
   let delta = uv*9.-vec2f(2.27,0.24)*sampleXY;
   let offset = delta+2.3*sqrt(t/(1.-t))*d;
   let L = vec2f(17.9776)/(17.9776+vec2f(dot(delta,delta),dot(offset,offset)));
   acc += vec4f(vis*(1.-fc),vis*fc,L*L);
 }
 return acc/128.;
}`);
export async function bake(reference){
 const renderer=new WebGPURenderer({antialias:false});
 const target=new RenderTarget(64,64,{depthBuffer:false});
 const mat=new MeshBasicNodeMaterial();
 try {
  await renderer.init();
  if(!renderer.backend.isWebGPUBackend)throw Error('WebGPU unavailable');
  mat.fragmentNode=integrate(screenCoordinate);
  const quad=new QuadMesh(mat);
  renderer.setRenderTarget(target);
  quad.render(renderer);
  const data=await renderer.readRenderTargetPixelsAsync(target,0,0,64,64);
  let deviation=0;
  for(let i=0;i<reference.length;i++)deviation=Math.max(deviation,Math.abs(reference[i]-data[i]));
  if(!(deviation<=3))throw Error('LUT mismatch '+deviation);
  return {data,deviation};
 } finally {target.dispose();mat.dispose();renderer.dispose()}
}
