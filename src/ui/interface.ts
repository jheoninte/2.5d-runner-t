import type { Session } from '../game/session';
import { CHAMBERS, type Chamber } from '../game/chambers';
import { settings, storeSettings } from '../game/settings';

const arrow='<span aria-hidden="true">↗</span>';
export class Interface {
  private signature='';
  private options=false;
  private roomSelect=false;
  private previousFocus:HTMLElement|null=null;
  constructor(private root:HTMLElement,private session:Session,private changed:()=>void) {
    root.addEventListener('click',e=>{
      const button=(e.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
      if(!button)return;
      const action=button.dataset.action;
      if(action==='start')session.start();
      if(action==='rooms'){this.roomSelect=!this.roomSelect;this.options=false;}
      if(action==='settings'){this.options=!this.options;this.roomSelect=false;}
      if(action==='close'){this.options=false;this.roomSelect=false;}
      if(action==='room')session.start(Number(button.dataset.room));
      if(action==='pause')session.pause();
      if(action==='resume')session.resume();
      if(action==='retry')session.retry();
      if(action==='restart')session.restart();
      if(action==='next')session.next();
      if(action==='title'){session.title();this.options=false;this.roomSelect=false;}
      if(action==='motion'){settings.reduceMotion=!settings.reduceMotion;storeSettings();}
      if(action==='quality'){settings.quality=settings.quality==='high'?'balanced':'high';storeSettings();}
      this.changed();this.update(true);
    });
    document.addEventListener('keydown',e=>{
      if(e.code==='Escape'&&(this.options||this.roomSelect)){this.options=false;this.roomSelect=false;this.update(true);e.stopImmediatePropagation();return;}
      const dialog=root.querySelector<HTMLElement>('[role="dialog"]');
      if(e.key==='Tab'&&dialog){
        const buttons=[...dialog.querySelectorAll<HTMLButtonElement>('button')];
        const first=buttons[0],last=buttons.at(-1);
        if(e.shiftKey&&document.activeElement===first){last?.focus();e.preventDefault();}
        else if(!e.shiftKey&&document.activeElement===last){first?.focus();e.preventDefault();}
      }
    },true);
  }
  private button(action:string,label:string,primary=false,extra='') {return `<button class="${primary?'primary':'quiet'}" data-action="${action}" ${extra}>${label}</button>`;}
  private optionsMarkup() {
    return `<div class="scrim"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="options-title"><p class="eyebrow">MAKE YOURSELF AT HOME</p><h2 id="options-title">A quieter workshop.</h2><p class="body-copy">Adjust the presentation. The challenge stays the same.</p>
      ${this.button('motion',`Reduced motion <strong>${settings.reduceMotion?'On':'Off'}</strong>`,false,`aria-pressed="${settings.reduceMotion}"`)}
      ${this.button('quality',`Graphics <strong>${settings.quality==='high'?'High · shadows & bloom':'Balanced · lighter rendering'}</strong>`)}
      <p class="small-print">This art study has no soundtrack yet. Gamepad support and progression saves are in development.</p>
      ${this.button('close','Back to the workshop',true)}</section></div>`;
  }
  private roomsMarkup() {
    return `<div class="scrim"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="rooms-title"><p class="eyebrow">CAMPAIGN CONVERSION PREVIEW</p><h2 id="rooms-title">The first step.</h2>${CHAMBERS.map((c,i)=>this.button('room',`<span>0${i+1} &nbsp; ${c.name}</span>${arrow}`,false,`data-room="${i}"`)).join('')}${this.button('close','Back')}</section></div>`;
  }
  private title() {
    return `<div class="title-shade"></div><header class="masthead"><a class="wordmark" href="./" aria-label="Afterlight home"><span class="mark">✳</span> AFTERLIGHT <span class="wordmark-note">A LITTLE SPARK REMAINS</span></a><span class="edition">A PREMIUM 2.5D ADVENTURE</span></header>
    <section class="title-copy"><p class="eyebrow"><span class="line"></span> THE TOYMAKER’S TEST</p><h1>Some things<br>are worth<br><em>restarting.</em></h1><p class="intro">A forgotten workshop. A small, stubborn soul.<br>And a way forward in everything left behind.</p><div class="title-actions">${this.button('start',`Enter the workshop ${arrow}`,true)}${this.button('rooms','Choose a stage <span aria-hidden="true">→</span>')}</div><div class="chapter-stamp"><span>01</span><div>THE ASSEMBLY ROOM<br><small>Where every ending begins.</small></div></div></section>
    <aside class="specimen"><span class="specimen-line"></span><p>UNIT T — REPAIR AUTOMATON<br><small>Condition: a little more hopeful.</small></p></aside><footer class="title-footer"><span>EVERY ENDING LEAVES A WAY FORWARD.</span><div>${this.button('settings','Settings')}<span class="study-tag">STAGE 01 / PLAYABLE PREVIEW</span></div></footer>`;
  }
  private hud(chamber:Chamber) {
    return `<header class="game-header"><div class="room-title"><span class="eyebrow">${chamber.subtitle}</span><h2>${chamber.name}</h2></div><div class="run-info"><span>ATTEMPT <b id="attempt">${String(this.session.attempts).padStart(2,'0')}</b></span><span>SHELLS <b id="shells">${this.session.shells.length} / ${this.session.maxShells}</b></span>${this.button('pause','Ⅱ <span class="pause-label">Pause</span>',false,'aria-label="Pause game"')}</div></header>
    <footer class="game-footer"><p>${chamber.note}</p><div class="key-guide"><kbd>A</kbd><kbd>D</kbd> move <i></i><kbd>SPACE</kbd> jump <i></i><kbd>R</kbd> retry <i></i><kbd>ESC</kbd> pause</div></footer>
    <nav class="touch-deck" aria-label="Game controls"><div><button data-control="ArrowLeft" aria-label="Move left">←</button><button data-control="ArrowRight" aria-label="Move right">→</button></div><button data-control="Space" aria-label="Jump">↑ <span>JUMP</span></button></nav>`;
  }
  update(force=false) {
    const session=this.session;
    const sig=`${session.phase}/${session.index}/${this.options}/${this.roomSelect}/${settings.reduceMotion}/${settings.quality}`;
    if(!force&&sig===this.signature)return;
    const oldPhase=this.signature.split('/')[0];this.signature=sig;
    let markup=session.phase==='title'?this.title():this.hud(session.chamber);
    if(session.phase==='paused')markup+=`<div class="scrim"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="pause-title"><p class="eyebrow">TAKE YOUR TIME</p><h2 id="pause-title">A moment of stillness.</h2>${this.button('resume','Keep going',true)}${this.button('retry','Retry · keep shells')}${this.button('restart','Reset room · clear shells')}${this.button('settings','Settings')}${this.button('title','Return to title')}</section></div>`;
    if(session.phase==='dead')markup+=`<div class="death-note" role="status"><span class="mark">✳</span> ${session.lastShellAdded?'A shell remains.':'A little restart.'}<small>Rewinding the little machine…</small></div>`;
    if(session.phase==='clear')markup+=`<div class="scrim"><section class="dialog clear-dialog" role="dialog" aria-modal="true" aria-labelledby="clear-title"><span class="mark">✳</span><p class="eyebrow">CURRENT RESTORED</p><h2 id="clear-title">A little further.</h2><p class="body-copy">${session.attempts} attempt${session.attempts===1?'':'s'} · ${(session.elapsedTicks/60).toFixed(1)} seconds<br>Everything you left behind helped you get here.</p>${this.button('next',session.index===CHAMBERS.length-1?'Finish the preview':'Into the next room '+arrow,true)}${this.button('title','Return to title')}</section></div>`;
    if(session.phase==='complete')markup=`<div class="scrim complete"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="complete-title"><span class="mark">✳</span><p class="eyebrow">STAGE 01 COMPLETE</p><h2 id="complete-title">The workshop<br>is waking up.</h2><p class="body-copy">The original first stage, in a new world.<br>The rest of the campaign is still being converted.</p><p class="small-print">iPhone premium game preview. Final art, audio, native packaging and the remaining stages are still ahead.</p>${this.button('title','Back to the beginning',true)}</section></div>`;
    if(this.options)markup+=this.optionsMarkup();else if(this.roomSelect)markup+=this.roomsMarkup();
    const active=document.activeElement as HTMLElement|null;
    const focusAction=active?.dataset.action;
    this.root.innerHTML=markup;
    const dialogs=[...this.root.querySelectorAll<HTMLElement>('[role="dialog"]')];
    if(dialogs.length){
      const top=dialogs.at(-1)!;
      for(const child of this.root.children)if(child!==top.parentElement)(child as HTMLElement).inert=true;
      for(const d of dialogs.slice(0,-1))d.inert=true;
      if(!this.previousFocus)this.previousFocus=active;
      (focusAction?top.querySelector<HTMLButtonElement>(`[data-action="${focusAction}"]`):null)?.focus();
      if(!top.contains(document.activeElement))top.querySelector<HTMLButtonElement>('button')?.focus();
    }else if(oldPhase!==session.phase||this.previousFocus){
      this.previousFocus=null;
      const first=session.phase==='play'?document.querySelector<HTMLCanvasElement>('#world'):this.root.querySelector<HTMLButtonElement>(session.phase==='title'?'[data-action="start"]':'[data-action="pause"]');first?.focus({preventScroll:true});
    }
  }
}
