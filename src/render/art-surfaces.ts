import {COLS,KIND,type Level} from '../core/sim';

/** Art orientation only: the source gravity region exposes the lower face of this tile. */
export function ceilingWalkFace(lv:Level,cell:number):boolean {
 const col=cell%COLS,row=Math.floor(cell/COLS);
 return lv.kind[(row+1)*COLS+col]===KIND.NONE&&lv.zones.some(z=>z.type==='g'&&col>=z.c0&&col<=z.c1&&row+1>=z.r0&&row+1<=z.r1);
}
