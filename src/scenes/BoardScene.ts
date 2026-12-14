import Phaser from 'phaser';
import { coordinates, type Link } from '../core/board';

type Point = {x:number; y:number};
type View = {
  tile:number;
  goal:number;
  links:Link[];
  selected?:number;
  landings?:number[];
  focus?:Set<string>;
  charges?:Map<string,number>;
  ghost?:Link;
  contrast:boolean;
};
export function point(tile:number):Point {
  const {col,row} = coordinates(tile,10);
  return {x:col*100+52,y:row*100+55};
}
const plum=0x231c31, ink=0x140f1c, brass=0xddb56c, tomato=0xe36c57, ivory=0xffefd0;
type Pen = Phaser.GameObjects.Graphics;
function stamp(g:Pen,p:Point,rows:string[],scale:number,palette:number[],alpha=1){
  const x=p.x-rows[0].length*scale/2, y=p.y-rows.length*scale/2;
  rows.forEach((row,j)=>{
    for(let i=0;i<row.length;){
      const code=row[i];
      let end=i+1;
      while(row[end]===code)end++;
      if(code!=='.')g.fillStyle(palette[Number(code)],alpha).fillRect(x+i*scale,y+j*scale,(end-i)*scale,scale);
      i=end;
    }
  });
}
const ladderBadge=[
  '.000000000.','01111111110','01222222210','01222322210','01223332210',
  '01233233210','01232223210','01222222210','01111111110','.000000000.'
];
const snakeBadge=[
  '...00000...','..0111110..','.011111110.','01121112110','01111111110',
  '.013111310.','.013313310.','..0131310..','...01110...','....010....','.....0.....'
];
const crown=[
  '.....1.....','1...111...1','11..111..11','11111111111','.112111211.',
  '.111111111.','.222222222.','.111111111.'
];
const pawn=[
  '....0000000....','..00111111100..','.0111333333100.','.0113332333310.',
  '011333222333310','013332222233310','013322212223310','013332222233310',
  '013333222333310','.0333332333310.','.0333333333110.','..03311111130..',
  '..00033333000..','....0000000....'
];
function path(from:number, to:number, snake:boolean, t:number, offset=0):Point {
  const a=point(from), b=point(to);
  const dx=b.x-a.x, dy=b.y-a.y;
  const d=Math.hypot(dx,dy) || 1;
  const bend = offset + (snake ? Math.sin(t*2*Math.PI)*Math.min(43,d*.18) : 0);
  return {x:a.x+dx*t-bend*dy/d,y:a.y+dy*t+bend*dx/d};
}

export class BoardScene extends Phaser.Scene {
  private grid!: Phaser.GameObjects.Graphics;
  private track!: Phaser.GameObjects.Graphics;
  private contact!: Pen;
  private pawn!: Phaser.GameObjects.Image;
  private current?:View;
  private lastGoal = -1;
  private lastContrast = false;
  constructor(private readonly ready:()=>void) {super('Board')}
  create(){
    this.grid=this.add.graphics();
    this.track=this.add.graphics();
    this.contact=this.add.graphics();
    this.pawn=this.makePawn();
    this.game.events.on(Phaser.Core.Events.POST_RENDER,()=>this.game.pause());
    this.scale.on('resize',()=>this.game.resume());
    this.game.canvas.addEventListener('webglcontextrestored',()=>this.game.resume());
    if(this.current) this.display(this.current);
    this.ready();
  }
  display(view:View) {
    this.current=view;
    if(!this.grid) return;
    this.game.resume();
    if(view.goal!==this.lastGoal || view.contrast!==this.lastContrast){
      this.lastGoal=view.goal;
      this.lastContrast=view.contrast;
      this.grid.clear();
      this.drawCells(view);
    }
    const g=this.track.clear();
    for(const n of view.landings??[]) {
      const p=point(n);
      const x=p.x-50,y=p.y-53;
      g.fillStyle(brass,.17).fillRect(x,y,96,96);
      g.fillStyle(view.contrast?ivory:brass);
      for(const i of [0,1])for(const j of [0,1]){
        g.fillRect(x+i*78,y+j*92,18,4).fillRect(x+i*92,y+j*78,4,18);
      }
    }
    const opacity=(l:Link) => view.focus ? view.focus.has(l.id) ? 1 : .19 : view.contrast ? 1 : .84;
    for(const l of view.links) if(!view.focus?.has(l.id)) this.drawLink(l,opacity(l),false);
    for(const l of view.links) if(view.focus?.has(l.id)) this.drawLink(l,1,true);
    if(view.ghost) this.drawLink(view.ghost,1,true);
    for(const l of view.links) {
      const p=point(l.from), isUp=l.kind==='ladder';
      const left=view.charges?.get(l.id) ?? 2;
      const color=isUp ? brass : tomato;
      const alpha=left<=0 ? .32 : view.focus && !view.focus.has(l.id) ? .46 : 1;
      stamp(g,p,isUp?ladderBadge:snakeBadge,4,[ink,color,plum,ivory],alpha);
      for(let j=0;j<2;j++){
        const y=p.y-15+j*16;
        g.fillStyle(ink).fillRect(p.x+24,y,14,14);
        g.fillStyle(j<left?color:0x564958,alpha).fillRect(p.x+27,y+3,8,8);
        if(j<left)g.fillStyle(ivory,alpha).fillRect(p.x+27,y+3,4,4);
      }
    }
    const p=point(view.tile);
    this.contact.clear();
    this.pawn.setScale(1).setPosition(p.x,p.y);
  }
  travel(from:number,to:number,snake:boolean,progress:number) {
    if(!this.pawn) return;
    this.game.resume();
    const g=this.contact.clear();
    const linked=this.current?.charges?.size && this.current.tile===from && from!==to;
    if(!linked || progress>=1){
      const p=path(from,to,snake,progress);
      this.pawn.setScale(1).setPosition(p.x,p.y);
      return;
    }
    const touchdown=.91;
    const flight=Math.min(1,progress/touchdown);
    const p=path(from,to,snake,flight);
    const lift=4*flight*(1-flight);
    if(lift>0){
      g.fillStyle(ink,.42*lift).fillRect(Math.round(p.x)-22,Math.round(p.y)+21,44,8);
    }
    const landing=Math.max(0,(progress-touchdown)/(1-touchdown));
    const press=4*landing*(1-landing);
    if(press>0){
      const reach=32+4*Math.round(landing*2);
      const width=52-reach;
      const y=p.y+36;
      const color=this.current?.contrast?ivory:snake?tomato:brass;
      for(const edge of [2,0]){
        const weight=6+2*edge;
        const left=p.x-reach-edge,right=p.x+reach+edge;
        g.fillStyle(edge?ink:color,press);
        g.fillRect(left,y-6-edge,width+2*edge,weight).fillRect(left,y-16-edge,weight,10);
        g.fillRect(right-width-2*edge,y-6-edge,width+2*edge,weight).fillRect(right-weight,y-16-edge,weight,10);
      }
    }
    this.pawn.setScale(1+.07*press,1-.1*press).setPosition(p.x,p.y-8*lift+2.8*press);
  }
  private drawLink(l:Link,alpha:number,bright:boolean) {
    const g=this.track, up=l.kind==='ladder', color=up?brass:tomato;
    const a=point(l.from),b=point(l.to);
    const distance=Math.hypot(b.x-a.x,b.y-a.y);
    const count=Math.ceil(distance/5);
    const dot=(t:number,n=0)=>{
      const q=path(l.from,l.to,!up,t,n);
      return {x:Math.round(q.x/4)*4,y:Math.round(q.y/4)*4};
    };
    const stripe=(width:number,c:number,n=0)=>{
      g.fillStyle(c,alpha);
      for(let i=0;i<=count;i++){
        const q=dot(i/count,n);
        g.fillRect(q.x-width/2,q.y-width/2,width,width);
      }
    };
    stripe(up?26:20,ink);
    if(up){
      const bars=Math.max(3,Math.round(distance/23));
      for(let i=1;i<bars;i++){
        for(let j=-4;j<=4;j+=4){
          const q=dot(i/bars,j);
          g.fillStyle(0xbc844e,alpha).fillRect(q.x-3,q.y-3,6,6);
        }
      }
      stripe(6,bright?ivory:brass,-8);
      stripe(6,bright?ivory:brass,8);
    } else {
      stripe(12,bright?0xff9a78:color);
      const scales=Math.max(3,Math.round(distance/24));
      g.fillStyle(bright?ivory:0xffb082,alpha);
      for(let i=1;i<scales;i++){
        const q=dot(i/scales,2);
        g.fillRect(q.x-3,q.y-3,6,6);
      }
    }
    stamp(g,b,['.000.','01110','01010','01110','.000.'],4,[ink,color],alpha);
  }
  private drawCells(view:View) {
    const g=this.grid;
    g.fillStyle(plum).fillRect(0,0,1000,1000);
    for(let n=1;n<=100;n++){
      const p=point(n), x=p.x-52,y=p.y-55;
      const marked=n===view.goal;
      const opacity=n > view.goal ? .26 : 1;
      const dark=(x+y)%200===0;
      const color=marked?0x583a32:dark?0x173a34:0x21483f;
      const rim=marked?brass:view.contrast?0x94ae9a:dark?0x2a5246:0x345d50;
      g.fillStyle(0x102725,opacity).fillRect(x+2,y+5,96,94);
      g.fillStyle(rim,opacity).fillRect(x+2,y+2,96,93);
      g.fillStyle(color,opacity).fillRect(x+5,y+6,90,86);
      if(!view.contrast && !marked){
        g.fillStyle(0x82ac89,.1*opacity);
        for(let i=0;i<4;i++){
          const u=(n*23+i*37)%77,v=(n*19+i*11)%45;
          g.fillRect(x+9+u,y+34+v,6,3);
        }
      }
      if(marked)stamp(g,p,crown,5,[ink,brass,plum]);
    }
  }
  private makePawn() {
    const key='brass-token';
    if(!this.textures.exists(key)){
      const stampPad=this.make.graphics();
      const width=pawn[0].length*4,height=pawn.length*4;
      stamp(stampPad,{x:width/2,y:height/2},pawn,4,[ink,ivory,plum,brass]);
      stampPad.generateTexture(key,width,height).destroy();
      this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    return this.add.image(0,0,key);
  }
}
