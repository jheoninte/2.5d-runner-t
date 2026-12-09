import * as T from 'three';
import {ART} from './presentation';

/** A chipped, mineral-seamed weight. Its transform is still owned by source fy/fstate. */
export function fallingRock(parent:T.Group,seed:number){
  const geometry=new T.IcosahedronGeometry(1,1),positions=geometry.getAttribute('position');
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i),n=Math.max(Math.abs(x),Math.abs(y),Math.abs(z));
    const chip=.92+.06*Math.sin(x*17+y*29+z*31+seed*3);
    positions.setXYZ(i,x/n*.49*chip,y/n*.49*chip,z/n*.53*chip-.37);
  }
  geometry.computeVertexNormals();
  const material=new T.MeshStandardMaterial({color:ART.rockBreak.stoneColor,roughness:.91,metalness:.07,flatShading:true});
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRock;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvRock=position;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vRock;
      float crack(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=vRock.xy;
      float d=min(crack(p,vec2(.06,.49),vec2(-.12,.15)),crack(p,vec2(-.12,.15),vec2(.13,-.14)));
      d=min(d,crack(p,vec2(.13,-.14),vec2(-.04,-.49)));
      d=min(d,crack(p,vec2(-.12,.15),vec2(-.49,-.04)));
      d=min(d,crack(p,vec2(.13,-.14),vec2(.49,.05)));
      float front=smoothstep(-.02,.07,vRock.z);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.08,.11),front*(1.-smoothstep(.005,.022,d)));
      diffuseColor.rgb+=vec3(.12,.3,.34)*front*(1.-smoothstep(.001,.005,d));`);
  };
  const mesh=new T.Mesh(geometry,material);mesh.name='fractured-falling-rock';mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
  return mesh;
}
