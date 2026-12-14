import Phaser from 'phaser';
import { BoardScene, point } from '../scenes/BoardScene';

export function mountBoard() {
  return new Promise<{board:BoardScene,point:typeof point}>(resolve => {
    const board = new BoardScene(() => resolve({board,point}));
    new Phaser.Game({
      type:Phaser.CANVAS,width:1000,height:1000,parent:'game',backgroundColor:'#0d1017',
      scene:[board],audio:{noAudio:true},banner:false,input:{keyboard:false,mouse:false,touch:false},
      render:{antialias:true}
    });
  });
}
