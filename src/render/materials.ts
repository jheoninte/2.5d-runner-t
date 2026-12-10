import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const palette = Object.freeze({ ink: 0x101d24, steel: 0x253b42, ivory: 0xe9d7b2, brass: 0xad8352, teal: 0x79dfc7, danger: 0xee744e });
export const materials = {
  steel: new T.MeshStandardMaterial({ color: palette.steel, metalness: .65, roughness: .55 }),
  dark: new T.MeshStandardMaterial({ color: 0x111e23, metalness: .4, roughness: .65 }),
  ivory: new T.MeshPhysicalMaterial({ color: palette.ivory, metalness: .12, roughness: .29, clearcoat: .45, clearcoatRoughness: .3 }),
  brass: new T.MeshStandardMaterial({ color: palette.brass, metalness: .78, roughness: .32 }),
  rubber: new T.MeshStandardMaterial({ color: 0x172128, metalness: .1, roughness: .85 }),
  glass: new T.MeshPhysicalMaterial({ color: 0x11292f, metalness: .5, roughness: .13, clearcoat: 1 }),
  teal: new T.MeshStandardMaterial({ color: palette.teal, emissive: palette.teal, emissiveIntensity: 2.4, roughness: .25 }),
  exit: new T.MeshStandardMaterial({ color: 0x8bffbf, emissive: 0x43ff9a, emissiveIntensity: 3.2, roughness: .2, metalness:.15 }),
  floor: new T.MeshStandardMaterial({color:0x9b896b,metalness:.4,roughness:.58}),
  floorPanel: new T.MeshStandardMaterial({color:0x6e6557,metalness:.24,roughness:.72}),
  floorTop: new T.MeshStandardMaterial({color:0xe5c99b,metalness:.42,roughness:.24,envMapIntensity:1.15}),
  wallBody: new T.MeshStandardMaterial({color:0x7897aa,metalness:.28,roughness:.65,emissive:0x253b4e,emissiveIntensity:.2}),
  wallPanel: new T.MeshStandardMaterial({color:0x587c94,metalness:.18,roughness:.7,emissive:0x29465b,emissiveIntensity:.28}),
  wallEdge: new T.MeshStandardMaterial({color:0xa4bfce,metalness:.35,roughness:.44,emissive:0x456174,emissiveIntensity:.12}),
  amber: new T.MeshStandardMaterial({ color: 0xffc47f, emissive: 0xffba68, emissiveIntensity: 2.5 }),
  red: new T.MeshStandardMaterial({ color: palette.danger, emissive: 0x99361e, emissiveIntensity: .5, metalness: .4, roughness: .35 }),
  shell: new T.MeshStandardMaterial({ color: 0x6b8988, metalness: .45, roughness: .55 }),
};
const emissiveTrim = new Set<T.Material>([materials.teal, materials.exit, materials.amber]);
const rounded = new Map<string, T.BufferGeometry>();
export function box(parent: T.Object3D, size: [number,number,number], pos: [number,number,number], material: T.Material, radius = .04) {
  const key = [...size,radius].join(',');
  let geo = rounded.get(key);
  if (!geo) {
    // A small bevel spans only a few pixels at the nominal 40 px per world unit.
    // Retain the finer silhouette on larger rounds, such as the robot's visor.
    const bevel = Math.min(radius, ...size.map(v => v / 2));
    geo = bevel ? new RoundedBoxGeometry(...size, bevel <= .06 ? 1 : 2, bevel) : new T.BoxGeometry(...size);
    rounded.set(key, geo);
  }
  const m = new T.Mesh(geo,material);
  m.position.set(...pos);
  m.castShadow = !emissiveTrim.has(material) && !(Math.min(size[0], size[1]) < .08 && size[2] < .4);
  m.receiveShadow = !emissiveTrim.has(material);
  parent.add(m);
  return m;
}
const cylinders = new Map<string,T.BufferGeometry>();
export function cylinder(parent:T.Object3D, radius:number,height:number,pos:[number,number,number],material:T.Material,segments=24) {
  const key = [radius,height,segments].join(',');
  let geo=cylinders.get(key); if(!geo){geo=new T.CylinderGeometry(radius,radius,height,segments);cylinders.set(key,geo);}
  const m=new T.Mesh(geo,material);m.position.set(...pos);m.castShadow=!emissiveTrim.has(material);m.receiveShadow=!emissiveTrim.has(material);parent.add(m);return m;
}
export function torus(parent:T.Object3D,radius:number,tube:number,pos:[number,number,number],material:T.Material) {
  const m=new T.Mesh(new T.TorusGeometry(radius,tube,8,48),material);m.position.set(...pos);m.castShadow=!emissiveTrim.has(material);parent.add(m);return m;
}
export function bolt(parent:T.Object3D,x:number,y:number,z:number,scale=1) {
  const m=cylinder(parent,.045*scale,.028*scale,[x,y,z],materials.brass,6);m.rotation.x=Math.PI/2;
  m.castShadow=false;m.receiveShadow=false;
}
/** Dispose only per-instance geometry/materials; shared library primitives stay cached. */
export function disposeUnique(root:T.Object3D) {
  const sharedGeo=new Set([...rounded.values(),...cylinders.values()]);
  const sharedMat=new Set<T.Material>(Object.values(materials));
  root.traverse(o=>{if(o instanceof T.Mesh || o instanceof T.Points){if(!sharedGeo.has(o.geometry))o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])if(!sharedMat.has(m))m.dispose();}});
}

/** Merge fixed parts in the group's local space, preserving shadow and ordering flags. */
export function batchStatic(root:T.Group) {
  root.updateWorldMatrix(true,true);
  const inverse=root.matrixWorld.clone().invert();
  const groups=new Map<string,T.Mesh<T.BufferGeometry,T.Material>[]>();
  root.traverseVisible(o=>{
    if(!(o instanceof T.Mesh)||Array.isArray(o.material)||o instanceof T.InstancedMesh||o instanceof T.SkinnedMesh)return;
    const key=[o.material.id,o.castShadow,o.receiveShadow,o.renderOrder,o.layers.mask,o.frustumCulled].join(':');
    const list=groups.get(key)??[];list.push(o);groups.set(key,list);
  });
  const transform=new T.Matrix4();
  for(const list of groups.values()){
    if(list.length<2)continue;
    const first=list[0];
    const geometries=list.map(mesh=>{
      const geometry=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
      return geometry.applyMatrix4(transform.multiplyMatrices(inverse,mesh.matrixWorld));
    });
    const geometry=mergeGeometries(geometries,false);
    geometries.forEach(g=>g.dispose());
    if(!geometry)continue;
    const mesh=new T.Mesh(geometry,first.material);
    mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow;
    mesh.renderOrder=first.renderOrder;mesh.layers.mask=first.layers.mask;mesh.frustumCulled=first.frustumCulled;
    list.forEach(o=>o.removeFromParent());
    root.add(mesh);
  }
}
