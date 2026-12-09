export const CLOTH=Object.freeze({rows:19,columns:7,length:.78,width:.29,step:1/120,iterations:7,damping:.978,
  gravity:3.2,wind:1.25,breeze:2.4,flutter:1.05,inertia:.025,maxForce:35,minBack:-.255});
export interface CapeInput{vx:number;vy:number;face:number;onGround:boolean;t:number;}
/** Pinned, constrained cloth. These particles are art, never game collision objects. */
export class CapeSim {
  readonly positions=new Float32Array(CLOTH.rows*CLOTH.columns*3);
  private previous=new Float32Array(this.positions.length);
  private accumulator=0;private time=0;private tick=0;private velocityY=0;private enabled=false;private face=1;
  constructor(){this.reset(1);}
  reset(face:number){
    this.face=face;this.accumulator=0;this.time=0;
    for(let r=0;r<CLOTH.rows;r++)for(let c=0;c<CLOTH.columns;c++){
      const v=r/(CLOTH.rows-1),u=c/(CLOTH.columns-1)-.5,i=(r*CLOTH.columns+c)*3;
      this.positions[i]=-face*CLOTH.length*v*.94;
      this.positions[i+1]=u*CLOTH.width-CLOTH.length*v*.34;
      this.positions[i+2]=CLOTH.minBack-Math.sin(v*Math.PI)*.045+u*u*.035;
    }
    this.previous.set(this.positions);
  }
  update(dt:number,w:CapeInput,animate:boolean){
    if(w.t<this.tick){this.reset(w.face);this.velocityY=w.vy;}
    this.tick=w.t;
    if(!animate){if(this.enabled||this.face!==w.face)this.reset(w.face);this.enabled=false;this.velocityY=w.vy;return;}
    this.enabled=true;if(dt<=0)return;
    const acceleration=Math.max(-CLOTH.maxForce,Math.min(CLOTH.maxForce,(w.vy-this.velocityY)/Math.max(dt,.001)/40*CLOTH.inertia));
    this.velocityY=w.vy;this.accumulator+=Math.min(.05,dt);
    while(this.accumulator>=CLOTH.step-1e-9){
      this.accumulator-=CLOTH.step;this.time+=CLOTH.step;
      const forceX=-w.vx/40*CLOTH.wind-w.face*CLOTH.breeze;
      const forceY=-CLOTH.gravity+w.vy/40*.45+acceleration;
      for(let r=1;r<CLOTH.rows;r++)for(let c=0;c<CLOTH.columns;c++){
        const i=(r*CLOTH.columns+c)*3,v=r/(CLOTH.rows-1);
        const flutter=(Math.sin(this.time*5.7-r*.43+c*.48)+Math.sin(this.time*3.1-r*.24)*.35)*CLOTH.flutter*v;
        for(let k=0;k<3;k++){const x=this.positions[i+k],speed=(x-this.previous[i+k])*CLOTH.damping;
          const lift=Math.sin(this.time*7.2-r*.46)*1.8*v;
          this.positions[i+k]=x+speed+(k===0?forceX:k===1?forceY+lift:flutter)*CLOTH.step*CLOTH.step;this.previous[i+k]=x;}
      }
      for(let iteration=0;iteration<CLOTH.iterations;iteration++){
        for(let r=0;r<CLOTH.rows;r++)for(let c=0;c<CLOTH.columns;c++){
          const a=r*CLOTH.columns+c;
          if(r+1<CLOTH.rows)this.constrain(a,a+CLOTH.columns,CLOTH.length/(CLOTH.rows-1));
          if(c+1<CLOTH.columns)this.constrain(a,a+1,CLOTH.width/(CLOTH.columns-1));
          // Diagonal fibres resist ribbon collapse without making the trailing edge rigid.
          if(r+1<CLOTH.rows&&c+1<CLOTH.columns)this.constrain(a,a+CLOTH.columns+1,Math.hypot(CLOTH.length/(CLOTH.rows-1),CLOTH.width/(CLOTH.columns-1)),.18);
        }
        for(let r=1;r<CLOTH.rows;r++)for(let c=0;c<CLOTH.columns;c++){
          const i=(r*CLOTH.columns+c)*3;
          this.positions[i+2]=Math.min(CLOTH.minBack,this.positions[i+2]);
          if(w.onGround)this.positions[i+1]=Math.max(-.62,this.positions[i+1]);
        }
      }
    }
  }
  private constrain(a:number,b:number,rest:number,strength=1){
    if(b<CLOTH.columns)return;
    const ia=a*3,ib=b*3,p=this.positions;
    const dx=p[ib]-p[ia],dy=p[ib+1]-p[ia+1],dz=p[ib+2]-p[ia+2],length=Math.hypot(dx,dy,dz)||1;
    const pinned=a<CLOTH.columns,amount=(length-rest)/length*(pinned?1:.5)*strength;
    if(!pinned){p[ia]+=dx*amount;p[ia+1]+=dy*amount;p[ia+2]+=dz*amount;}
    p[ib]-=dx*amount;p[ib+1]-=dy*amount;p[ib+2]-=dz*amount;
  }
}
