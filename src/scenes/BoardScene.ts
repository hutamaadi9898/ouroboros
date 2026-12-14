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
const cyan = 0x22d3ee, coral = 0xff5575, gold = 0xffd686;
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
  private pawn!: Phaser.GameObjects.Graphics;
  private current?:View;
  private lastGoal = -1;
  private lastContrast = false;
  constructor(private readonly ready:()=>void) {super('Board')}
  create(){
    this.grid=this.add.graphics();
    this.track=this.add.graphics();
    this.pawn=this.add.graphics();
    this.drawPawn();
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
      g.fillStyle(gold,.11).fillRoundedRect(p.x-49,p.y-52,94,94,6);
      g.lineStyle(2,gold,.92).strokeRoundedRect(p.x-49,p.y-52,94,94,6);
    }
    const opacity=(l:Link) => view.focus ? view.focus.has(l.id) ? 1 : .15 : view.contrast ? .88 : .60;
    for(const l of view.links) this.drawLink(l,opacity(l),view.focus?.has(l.id) ?? false);
    if(view.ghost) this.drawLink(view.ghost,1,true);
    for(const l of view.links) {
      const p=point(l.from), isUp=l.kind==='ladder';
      const left=view.charges?.get(l.id) ?? 2;
      const color=isUp ? cyan : coral;
      const alpha=left<=0 ? .25 : view.focus && !view.focus.has(l.id) ? .4 : 1;
      g.fillStyle(0x09121c,.95).lineStyle(3.4,color,alpha);
      if(isUp) {
        g.fillRoundedRect(p.x-16,p.y-16,32,32,5).strokeRoundedRect(p.x-16,p.y-16,32,32,5);
        g.beginPath().moveTo(p.x-8,p.y+4).lineTo(p.x,p.y-5).lineTo(p.x+8,p.y+4).strokePath();
      } else {
        const corners=[[0,-21],[20,0],[0,21],[-20,0]].map(([x,y])=>new Phaser.Math.Vector2(p.x+x,p.y+y));
        g.fillPoints(corners,true).strokePoints(corners,true);
        for(const dir of [-1,1]) g.fillStyle(coral,alpha).fillTriangle(p.x+dir*9,p.y-5,p.x+dir*2,p.y-5,p.x+dir*4,p.y+7);
      }
      for(let j=0;j<2;j++){
        g.fillStyle(0x0c121b).fillCircle(p.x+31,p.y-8+j*15,7);
        g.fillStyle(color,j<left ? alpha : .15).fillCircle(p.x+31,p.y-8+j*15,4.7);
      }
    }
    const p=point(view.tile);
    this.pawn.setPosition(p.x,p.y);
  }
  travel(from:number,to:number,snake:boolean,progress:number) {
    if(!this.pawn) return;
    this.game.resume();
    const p=path(from,to,snake,progress);
    this.pawn.setPosition(p.x,p.y);
  }
  private drawLink(l:Link,alpha:number,bright:boolean) {
    const g=this.track, up=l.kind==='ladder', color=up?cyan:coral;
    const p=(t:number,n=0)=>path(l.from,l.to,!up,t,n);
    const a=p(0),b=p(1);
    const curve=(width:number,c:number,opacity:number,n=0)=>{
      g.lineStyle(width,c,opacity).beginPath().moveTo(p(0,n).x,p(0,n).y);
      const parts=up?1:45;
      for(let i=1;i<=parts;i++){const m=p(i/parts,n);g.lineTo(m.x,m.y)}
      g.strokePath();
    };
    if(bright) curve(31,color,.12);
    curve(up?24:17,0x060b12,alpha*.72);
    if(up){
      for(const n of [-9,9]) curve(bright?6:4,color,alpha,n);
      const count=Math.max(3,Math.round(Math.hypot(b.x-a.x,b.y-a.y)/21));
      for(let i=1;i<count;i++){
        const x=p(i/count,-9),y=p(i/count,9);
        g.lineStyle(3,color,alpha).lineBetween(x.x,x.y,y.x,y.y);
      }
    } else {
      curve(bright?14:10,color,alpha);
      curve(2,0xffc0bf,alpha*.7,1.5);
      for(let i=1;i<9;i++){
        const q=p(i/9);
        g.fillStyle(0xffbac3,alpha).fillCircle(q.x,q.y,2.7);
      }
    }
    g.fillStyle(0x0d1017,.9).fillCircle(b.x,b.y,9).lineStyle(3,color,alpha).strokeCircle(b.x,b.y,9);
  }
  private drawCells(view:View) {
    const g=this.grid;
    for(let n=1;n<=100;n++){
      const p=point(n), x=p.x-52,y=p.y-55;
      const marked=n===view.goal;
      const opacity=n > view.goal ? .33 : 1;
      const dark=(x+y)%200===0;
      const color=marked?0x382c1b:dark?0x141a26:0x1b2230;
      g.fillStyle(color,opacity).fillRoundedRect(x+1.5,y+1.5,97,97,5);
      if(marked || view.contrast) g.lineStyle(2,marked ? gold : 0x566072,opacity).strokeRoundedRect(x+2,y+2,96,96,5);
      if(marked){
        const crown=[[28,41],[42,51],[52,34],[62,51],[76,41],[69,65],[35,65]].map(([u,v])=>new Phaser.Math.Vector2(x+u,y+v));
        g.fillStyle(gold,.97).fillPoints(crown,true).fillRect(x+35,y+70,34,4);
      }
    }
  }
  private drawPawn() {
    const g=this.pawn;
    g.fillStyle(gold,.12).fillCircle(0,0,38);
    g.fillStyle(0x1b1510).fillCircle(0,0,27);
    g.lineStyle(3,gold).strokeCircle(0,0,26);
    g.fillStyle(gold).fillCircle(0,0,20);
    g.fillStyle(0x40270b).fillTriangle(-9,0,0,-15,9,0).fillTriangle(-9,0,0,15,9,0);
    g.fillStyle(0xfff7c9).fillCircle(0,0,4);
  }
}
