import { ART } from './presentation';

export interface MotionInput {t:number;vx:number;vy:number;onGround:boolean;dead:boolean;won:boolean;}
export interface RobotPose {scaleY:number;scaleX:number;lean:number;head:number;tuck:number;arms:number;}
const M=ART.motion;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const smooth=(a:number,b:number,t:number)=>{const u=clamp(t);return a+(b-a)*u*u*(3-2*u);};
const neutral=():RobotPose=>({scaleY:1,scaleX:1,lean:0,head:0,tuck:0,arms:0});

/** Visual performance only. Feet stay at the sim position; no anticipation delays input. */
export class RobotMotion {
  private jumpAge=10;private landAge=10;private impact=0;
  private lastTick=0;private grounded=false;private previousVy=0;private head=0;
  reset(){this.jumpAge=10;this.landAge=10;this.impact=0;this.head=0;this.previousVy=0;this.grounded=false;}
  sample(dt:number,w:MotionInput,enabled:boolean):RobotPose {
    if(w.t<this.lastTick)this.reset();this.lastTick=w.t;
    if(!enabled||w.dead||w.won){this.reset();this.grounded=w.onGround;this.previousVy=w.vy;return neutral();}
    if(!w.onGround&&w.vy<-60&&this.previousVy>=0){this.jumpAge=0;this.landAge=10;}
    if(w.onGround&&!this.grounded&&this.previousVy>90){this.landAge=0;this.impact=clamp(Math.abs(this.previousVy)/720);this.jumpAge=10;}
    this.grounded=w.onGround;this.previousVy=w.vy;
    const j=this.jumpAge,l=this.landAge;let sy=1;
    if(j<M.anticipate)sy=smooth(1,M.launchSquash,j/M.anticipate);
    else if(j<M.launch)sy=smooth(M.launchSquash,M.launchStretch,(j-M.anticipate)/(M.launch-M.anticipate));
    else if(j<M.recoverJump)sy=smooth(M.launchStretch,1,(j-M.launch)/(M.recoverJump-M.launch));
    if(l<M.landCompressTime)sy=smooth(1,1-M.landSquash*this.impact,l/M.landCompressTime);
    else if(l<M.landReboundTime)sy=smooth(1-M.landSquash*this.impact,1+M.landRebound*this.impact,(l-M.landCompressTime)/(M.landReboundTime-M.landCompressTime));
    else if(l<M.landSettleTime)sy=smooth(1+M.landRebound*this.impact,1,(l-M.landReboundTime)/(M.landSettleTime-M.landReboundTime));
    const airborne=!w.onGround&&w.t>0;
    const apex=airborne?Math.exp(-Math.pow(w.vy/M.apexVelocity,2)):0;
    const rise=airborne?clamp(-w.vy/720):0,fall=airborne?clamp(w.vy/720):0;
    const tuck=(rise*.45+apex*M.tuck)*(1-fall*.65);
    const lean=w.vx===0?0:-Math.max(-1,Math.min(1,w.vx/300))*M.lean*(w.onGround?1:.7);
    const targetHead=-lean*1.4+(1-sy)*.35;
    this.head+=(targetHead-this.head)*(1-Math.exp(-M.headFollow*Math.max(0,dt)));
    this.jumpAge+=dt;this.landAge+=dt;
    return{scaleY:sy,scaleX:1/Math.sqrt(sy),lean,head:this.head,tuck,arms:rise*.3+apex*M.armLift};
  }
}
