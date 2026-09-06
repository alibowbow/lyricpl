import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceStairs, stairsLayout, stairPosition, chairLayout } from './actorLayout.js';
import { drawPixelCharacter } from './pixelCharacter.js';

test('stair ascent stays continuous, reaches the top and never wraps back', () => {
  for (const [w,h] of [[260,200],[390,300],[900,600]]) {
    const layout=stairsLayout(w,h);let progress=0,previous=stairPosition(0,layout);
    for(let frame=0;frame<2400;frame++){
      progress=advanceStairs(progress,true);const next=stairPosition(progress,layout);
      assert(next.x>=previous.x,'backward teleport');assert(next.y<=previous.y,'drops down a stair');
      assert(next.x-previous.x<w*.005,'horizontal discontinuity');
      assert(previous.y-next.y<h*.004,'vertical discontinuity');
      previous=next;
    }
    assert.equal(progress,1);assert.equal(previous.moving,false);
    assert(previous.x<w&&previous.y>0,'top landing remains visible');
    assert.deepEqual(stairPosition(advanceStairs(progress,true),layout),previous);
  }
});

test('pause and resizing preserve the current stair and route progress', () => {
  for(const p of [0,.17,.5,.93,1]){
    assert.equal(advanceStairs(p,false),p);
    const wide=stairPosition(p,stairsLayout(900,600)),narrow=stairPosition(p,stairsLayout(390,300));
    assert(Math.abs(wide.x/900-narrow.x/390)<1e-12);
    assert(Math.abs(wide.y/600-narrow.y/300)<1e-12);
  }
});

function raster(options,p,anchorY){
  const pixels=new Map(),c={fillStyle:'',globalAlpha:1,save(){},restore(){},
    fillRect(x,y,w,h){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)pixels.set(`${xx},${yy}`,this.fillStyle);}};
  drawPixelCharacter(c,100,anchorY,p,options);return pixels;
}

test('seated shoe soles meet the chair floor at every sprite scale and gaze',()=>{
  for(const p of [3,5,7,9,15])for(const look of [-1,0,1]){
    const seat=chairLayout(100,150,p),frame=raster({seated:true,look},p,seat.y);
    const soles=[...frame].filter(([,c])=>c==='#596779').map(([k])=>k.split(',').map(Number));
    assert.equal(Math.max(...soles.map(([,y])=>y))+1,seat.floorY);
    assert(soles.every(([x])=>x>=seat.x&&x<seat.x+seat.w),'legs stay beneath the seat');
    assert(frame.has(`100,${seat.y-1}`),'body contacts the seat surface');
  }
});

test('kneeling soles rest on the ground instead of extending underneath it',()=>{
  for(const p of [3,5,9,15]){
    const frame=raster({kneeling:true},p,150);
    const soles=[...frame].filter(([,c])=>c==='#596779').map(([k])=>Number(k.split(',')[1]));
    assert.equal(Math.max(...soles)+1,150);
  }
});
