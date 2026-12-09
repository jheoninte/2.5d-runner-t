import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Authored stone surface/mesh kit, generated locally without external artwork. */
export class StoneKit {
  readonly stone:T.MeshStandardMaterial[]=[];
  readonly pale:T.MeshStandardMaterial;
  readonly gold=new T.MeshStandardMaterial({color:0x9b8968,metalness:.5,roughness:.58});
  readonly violet=new T.MeshStandardMaterial({color:0x987cff,emissive:0x7858ed,emissiveIntensity:2.4,roughness:.45});
  private textures:T.Texture[]=[];
  private geometries=new Map<string,T.BufferGeometry>();
  constructor(){
    const size=256,height=new Float32Array(size*size),color=new Uint8Array(size*size*4),normal=new Uint8Array(size*size*4),rough=new Uint8Array(size*size*4);
    const hash=(x:number,y:number)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
    const noise=(x:number,y:number)=>{const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,s=u*u*(3-2*u),t=v*v*(3-2*v);return (hash(a,b)*(1-s)+hash(a+1,b)*s)*(1-t)+(hash(a,b+1)*(1-s)+hash(a+1,b+1)*s)*t;};
    for(let y=0;y<size;y++)for(let x=0;x<size;x++)height[y*size+x]=noise(x*.05,y*.05)*.6+noise(x*.19,y*.19)*.25+hash(x,y)*.15;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=(y*size+x)*4,h=height[y*size+x];
      const vein=Math.abs(Math.sin(x*.025+y*.018+h*3.3))<.045?.16:0;
      const shade=Math.max(.2,.65+h*.33-vein);
      color[i]=shade*235;color[i+1]=shade*239;color[i+2]=shade*242;color[i+3]=255;
      const dx=height[y*size+(x+1)%size]-height[y*size+(x+size-1)%size],dy=height[((y+1)%size)*size+x]-height[((y+size-1)%size)*size+x];
      const n=new T.Vector3(-dx*.75,-dy*.75,1).normalize();normal[i]=(n.x*.5+.5)*255;normal[i+1]=(n.y*.5+.5)*255;normal[i+2]=(n.z*.5+.5)*255;normal[i+3]=255;
      rough[i]=rough[i+1]=rough[i+2]=195+h*45;rough[i+3]=255;
    }
    const texture=(data:Uint8Array,srgb=false)=>{const t=new T.DataTexture(data,size,size,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;if(srgb)t.colorSpace=T.SRGBColorSpace;this.textures.push(t);return t;};
    const map=texture(color,true),normalMap=texture(normal),roughnessMap=texture(rough);
    for(const tint of [0x768c96,0x84969b,0x697f8a,0x8f9c9e,0x617884])this.stone.push(new T.MeshStandardMaterial({color:tint,map,normalMap,normalScale:new T.Vector2(.45,.45),roughnessMap,roughness:.95,metalness:.025}));
    this.pale=this.stone[1].clone();this.pale.color.setHex(0xb6b9ae);
  }
  block(parent:T.Object3D,size:[number,number,number],position:[number,number,number],seed=0,material?:T.Material){
    const variant=Math.abs(seed)%4,key=[...size,variant].join(',');let geo=this.geometries.get(key);
    if(!geo){
      geo=new RoundedBoxGeometry(...size,2,Math.min(.055,...size.map(s=>s*.12)));
      const p=geo.getAttribute('position');
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i),edge=Math.max(Math.abs(x)/(size[0]/2),Math.abs(y)/(size[1]/2),Math.abs(z)/(size[2]/2));
        const chip=Math.sin(x*31+y*23+z*29+variant*7)*.006*edge;
        p.setXYZ(i,x+chip,y+chip*.4,z+chip*.7);
      }
      geo.computeVertexNormals();this.geometries.set(key,geo);
    }
    const mesh=new T.Mesh(geo,material??this.stone[Math.abs(seed)%this.stone.length]);mesh.position.set(...position);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
  ring(parent:T.Object3D,x:number,y:number,z:number,radius:number,seed=0){
    const root=new T.Group();root.position.set(x,y,z);parent.add(root);
    const count=Math.ceil(radius*10),thickness=radius>.9?.38:.24;
    for(let row=0;row<2;row++)for(let i=0;i<count;i++){
      const a=(i+(row?0.5:0))/count*Math.PI*2,r=radius-row*thickness*.94;
      const stone=this.block(root,[r*Math.PI*2/count*.95,thickness,.56+row*.16],[Math.cos(a)*r,Math.sin(a)*r,-row*.12],i+row*7+seed);stone.rotation.z=a+Math.PI/2;
    }
    return root;
  }
  dispose(){for(const t of this.textures)t.dispose();for(const g of this.geometries.values())g.dispose();}
}
