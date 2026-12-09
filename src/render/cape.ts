import * as T from 'three';
import { CapeSim,CLOTH,type CapeInput } from './cape-sim';

export class Cape {
  readonly root=new T.Group();
  readonly sim=new CapeSim();
  readonly mesh:T.Mesh;
  constructor(){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(this.sim.positions,3).setUsage(T.DynamicDrawUsage));
    const uv=new Float32Array(CLOTH.rows*CLOTH.columns*2),indices:number[]=[];
    for(let r=0;r<CLOTH.rows;r++)for(let c=0;c<CLOTH.columns;c++){
      const i=r*CLOTH.columns+c;uv[i*2]=c/(CLOTH.columns-1);uv[i*2+1]=r/(CLOTH.rows-1);
      if(r+1<CLOTH.rows&&c+1<CLOTH.columns){indices.push(i,i+CLOTH.columns,i+1,i+1,i+CLOTH.columns,i+CLOTH.columns+1);}
    }
    g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
    const colors=new Float32Array(CLOTH.rows*CLOTH.columns*3);
    const shade=new T.Color();
    for(let r=0;r<CLOTH.rows;r++)for(let c=0;c<CLOTH.columns;c++){
      const v=r/(CLOTH.rows-1),u=c/(CLOTH.columns-1);
      shade.setHex(c===0||c===CLOTH.columns-1?0xe64e42:0xc91e30);
      shade.multiplyScalar(.72+.28*Math.sin(u*Math.PI)+v*.12);shade.toArray(colors,(r*CLOTH.columns+c)*3);
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    const fabric=new T.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,roughness:.84,metalness:0,side:T.DoubleSide,sheen:.4,sheenColor:0xc42c42,sheenRoughness:.8,specularIntensity:.25});
    fabric.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec2 vCapeUv;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvCapeUv=uv;');
      shader.fragmentShader='varying vec2 vCapeUv;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      float notch = .13 * (1.0 - abs(vCapeUv.x * 2.0 - 1.0));
      if (vCapeUv.y > 1.0 - notch) discard;`);
    };
    this.mesh=new T.Mesh(g,fabric);this.mesh.castShadow=true;this.mesh.frustumCulled=false;this.root.add(this.mesh);
  }
  update(dt:number,input:CapeInput,enabled:boolean){
    this.sim.update(dt,input,enabled);this.mesh.geometry.getAttribute('position').needsUpdate=true;this.mesh.geometry.computeVertexNormals();
  }
}
