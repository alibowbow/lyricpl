import test from 'node:test';
import assert from 'node:assert/strict';
import {drawPixelHead} from './pixelCharacter.js';

// Record final sprite pixels, including overdraw, without a browser dependency.
function raster(options){
  const pixels=new Map();
  const c={fillStyle:'',fillRect(x,y,w,h){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)pixels.set(`${xx},${yy}`,this.fillStyle);}};
  drawPixelHead(c,7.5,7,15,options);return pixels;
}
for(const female of [false,true]){
  test(`${female?'companion':'lead'} gaze stays inside fixed eye sockets`,()=>{
    const left=raster({female,look:-1}),right=raster({female,look:1});
    const changed=[...left].filter(([key,color])=>right.get(key)!==color).map(([key])=>key).sort();
    assert.deepEqual(changed,['10,9','4,9','5,9','9,9']);
  });
  test(`${female?'companion':'lead'} hair survives every expression and blink`,()=>{
    const base=raster({female});
    const hair=new Set(female?['#352a30','#594047','#85605e']:['#192435','#304057','#4f647d']);
    for(const look of [-1,0,1])for(const mood of ['wist','sad','smile'])for(const time of [0,165,235]){
      const frame=raster({female,look,mood,time});
      for(const [key,color] of base)if(hair.has(color))assert.equal(frame.get(key),color,`${key}: ${look}/${mood}/${time}`);
    }
  });
  test(`${female?'companion':'lead'} blink closes both eyes without moving the mouth`,()=>{
    const open=raster({female}),closed=raster({female,time:female?165:235});
    assert.equal([...closed.values()].filter(v=>v==='#634c4c').length,4);
    assert.equal(closed.get('7,11'),open.get('7,11'));
  });
}
