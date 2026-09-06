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
  test(`${female?'companion':'lead'} open eyes stay vertical at every gaze`,()=>{
    for(const look of [-1,0,1])for(const mood of ['wist','sad','smile']){
      const frame=raster({female,look,mood});
      const eyes=[...frame].filter(([,color])=>color===(female?'#49373b':'#333039')).map(([key])=>key.split(',').map(Number));
      assert.equal(eyes.length,4);
      const columns=[...new Set(eyes.map(([x])=>x))];assert.equal(columns.length,2);
      for(const x of columns)assert.deepEqual(eyes.filter(([xx])=>xx===x).map(([,y])=>y),[8,9]);
    }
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
    assert.equal([...closed.values()].filter(v=>v==='#634c4c').length,2);
    assert.equal(closed.get('7,11'),open.get('7,11'));
  });
  test(`${female?'companion':'lead'} mouth stays centered beneath both eyes at every gaze`,()=>{
    for(const look of [-1,-.31,-.3,0,.3,.31,1])for(const mood of ['wist','sad','smile']){
      const frame=raster({female,look,mood});
      const points=color=>[...frame].filter(([,v])=>v===color).map(([key])=>key.split(',').map(Number));
      const eyes=points(female?'#49373b':'#333039'),mouth=points(mood==='smile'?'#a76c63':'#b48172');
      const center=pixels=>pixels.reduce((sum,[x])=>sum+x+.5,0)/pixels.length;
      assert.equal(mouth.length,2,`${look}/${mood}: full lip`);
      assert.equal(center(mouth),center(eyes),`${look}/${mood}: face axis`);
      assert(mouth.every(([,y])=>y===11),'lip stays below the nose');
      const closed=raster({female,look,mood,time:female?165:235});
      for(const [x,y] of mouth)assert.equal(closed.get(`${x},${y}`),frame.get(`${x},${y}`));
    }
  });
}
