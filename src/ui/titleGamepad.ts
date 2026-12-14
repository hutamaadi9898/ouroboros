type Direction = 'ArrowUp'|'ArrowDown'|'ArrowLeft'|'ArrowRight';
type Command = Direction|'confirm'|'back';

function command(pad:Gamepad, held:boolean):Command|undefined {
  const down=(index:number)=>pad.buttons[index]?.pressed;
  if(down(1))return 'back';
  if(down(0))return 'confirm';
  if(down(12))return 'ArrowUp';
  if(down(13))return 'ArrowDown';
  if(down(14))return 'ArrowLeft';
  if(down(15))return 'ArrowRight';
  const [x=0,y=0]=pad.axes;
  const threshold=held ? .32 : .62;
  if(Math.max(Math.abs(x),Math.abs(y))<threshold)return;
  if(Math.abs(x)>Math.abs(y))return x<0?'ArrowLeft':'ArrowRight';
  return y<0?'ArrowUp':'ArrowDown';
}

function controls(root:HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>('button:enabled,a[href],input:enabled,select:enabled,summary'))
    .filter(el=>el.tabIndex>=0 && el.getClientRects().length && !el.hasAttribute('readonly'));
}

function neighbor(items:HTMLElement[], current:HTMLElement, direction:Direction){
  const vertical=direction==='ArrowDown'||direction==='ArrowUp';
  const sign=direction==='ArrowDown'||direction==='ArrowRight'?1:-1;
  const here=current.getBoundingClientRect();
  let best:HTMLElement|undefined, distance=Infinity;
  for(const item of items){
    if(item===current)continue;
    const rect=item.getBoundingClientRect();
    const dx=(rect.left+rect.right-here.left-here.right)/2;
    const dy=(rect.top+rect.bottom-here.top-here.bottom)/2;
    const ahead=sign*(vertical?dy:dx);
    if(ahead<8)continue;
    const cross=Math.abs(vertical?dx:dy);
    const gap=vertical?Math.max(0,here.left-rect.right,rect.left-here.right):Math.max(0,here.top-rect.bottom,rect.top-here.bottom);
    const score=ahead+gap*2+cross*.18;
    if(score<distance-.5){best=item;distance=score}
  }
  return best;
}

function moveSelect(input:HTMLSelectElement,step:number){
  for(let i=input.selectedIndex+step;input.options[i];i+=step){
    if(input.options[i].disabled)continue;
    input.selectedIndex=i;
    input.dispatchEvent(new Event('change',{bubbles:true}));
    break;
  }
}

function menuTarget(items:HTMLElement[],active:HTMLElement,key:Direction){
  const rows:HTMLElement[][]=[];
  for(const item of items){
    const row=rows.at(-1);
    if(row&&row[0].offsetTop===item.offsetTop)row.push(item);
    else rows.push([item]);
  }
  const index=rows.findIndex(row=>row.includes(active));
  const row=rows[index];
  const step=key==='ArrowRight'||key==='ArrowDown'?1:-1;
  if(key==='ArrowLeft'||key==='ArrowRight'){
    if(row.length===1)return rows[1].at(step===1?-1:0);
    return row[(row.indexOf(active)+step+row.length)%row.length];
  }
  const next=rows[(index+step+rows.length)%rows.length];
  if(row.length===1)return next[0];
  const column=row.indexOf(active)/(row.length-1);
  return next[Math.round(column*(next.length-1))];
}

function navigate(key:Command){
  if(!document.getElementById('loading')!.hidden)return;
  const dialog=document.querySelector<HTMLDialogElement>('dialog[open]');
  const menu=document.querySelector<HTMLElement>('#title-menu:not([hidden])');
  const root=dialog??menu??document.getElementById('app')!;
  const items=controls(root);
  const origin=items.find(item=>item===document.activeElement);
  const primary=root.querySelector<HTMLElement>('#menu-continue:not([hidden]),#menu-start:not([hidden]),#roll,#keep,#next,#again');
  const active=origin??primary??items[0];
  if(!active)return;
  const skip=root.querySelector<HTMLElement>('#skip');
  if(skip){
    if(key==='confirm')skip.click();
    return;
  }
  if(key==='back'){
    if(dialog){dialog.close();return}
    if(menu)return;
    if(active.dataset.tile&&!root.querySelector('.buys [aria-pressed=true]'))primary?.focus();
    else document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
    return;
  }
  if(key==='confirm'){
    if(active instanceof HTMLSelectElement || active instanceof HTMLInputElement&&active.type==='text'){
      items[items.indexOf(active)+1]?.focus();
      return;
    }
    active.focus();
    active.click();
    return;
  }
  if(!origin){active.focus();return}
  if(menu && !dialog){
    menuTarget(items,active,key)?.focus();
    return;
  }
  if(active.dataset.tile){
    active.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
    return;
  }
  if(active instanceof HTMLSelectElement && (key==='ArrowLeft'||key==='ArrowRight')){
    moveSelect(active,key==='ArrowLeft'?-1:1);
    return;
  }
  const next=neighbor(items,active,key);
  if(next)next.focus();
  else if(dialog && (key==='ArrowUp'||key==='ArrowDown'))dialog.scrollBy(0,dialog.clientHeight*.65*(key==='ArrowUp'?-1:1));
}

export function connectGamepad(intent:()=>void){
  if(typeof navigator.getGamepads!=='function')return;
  let frame=0;
  const held=new Set<number>();
  const poll=()=>{
    frame=0;
    if(document.hidden || !document.hasFocus())return;
    let pads:ReturnType<Navigator['getGamepads']>;
    try{pads=navigator.getGamepads()}catch{return}
    let listening=false,handled=false;
    for(const pad of pads){
      if(!pad?.connected || pad.mapping!=='standard')continue;
      listening=true;
      const key=command(pad,held.has(pad.index));
      if(!key){held.delete(pad.index);continue}
      if(held.has(pad.index))continue;
      held.add(pad.index);
      if(!handled){
        handled=true;
        intent();
        document.body.classList.add('pad-active');
        navigate(key);
      }
    }
    if(listening)frame=requestAnimationFrame(poll);
  };
  const wake=()=>{if(!frame)frame=requestAnimationFrame(poll)};
  window.addEventListener('gamepadconnected',wake);
  window.addEventListener('gamepaddisconnected',e=>held.delete(e.gamepad.index));
  window.addEventListener('focus',wake);
  document.addEventListener('visibilitychange',wake);
  document.addEventListener('pointerdown',()=>document.body.classList.remove('pad-active'),true);
  wake();
}
