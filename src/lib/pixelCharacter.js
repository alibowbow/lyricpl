import { pixelScale } from './actorLayout.js';
// One shared, code-authored sprite for every lyric scene and pose.
// 40 pixels tall: 14 head, 14 torso, 12 legs. Neck exposure is one pixel.
const P = {
  ink:'#151e2b', hair:'#192435', hairMid:'#304057', hairLight:'#4f647d',
  skin:'#e8b797', skinLight:'#f5cfaa', skinShade:'#b77e6c',
  coat:'#354357', coatDark:'#253244', coatLight:'#53667c', seam:'#718091',
  shirt:'#202936', pants:'#243044', pantsLight:'#46586e', sole:'#596779',
};
// Fringe ends above the eye sockets; side locks stay outside the face mask.
const HEAD = [
  '.....hhhhhh....',
  '...hhhhhhhhh...',
  '..hhmmmmmmhhh..',
  '.hhmmllllmmhhh.',
  '.hmmmmlmmmhhhh.',
  '.hmmmhmmssshhh.',
  '.hhmhhsssssshh.',
  '.hhssssssssshh.',
  '..dsssssssssd..',
  '..dsssssssssd..',
  '..dsssssssssd..',
  '...dsssssssd...',
  '....dsssssd....',
  '.....ddddd.....',
];
const FEMALE_HEAD = [
  '.....hhhhhh....',
  '...hhhhhhhhh...',
  '..hhmmmmmmhhh..',
  '.hhmllmmllmmhh.',
  '.hmllmmhmmmhhh.',
  '.hmmmhssshmmhh.',
  '.hmmhssssshmhh.',
  '.hmsssssssssmh.',
  '.hdsssssssssdh.',
  '.hdsssssssssdh.',
  '.hdsssssssssdh.',
  '.hhdsssssssdhh.',
  '.hhhdsssssdhhh.',
  '..hhhdddddhhh..',
];
const F = {
  ...P,hair:'#352a30',hairMid:'#594047',hairLight:'#85605e',
  skin:'#edbda1',skinLight:'#f6d3b0',skinShade:'#c18b78',
};
function rect(c,x,y,w,h,color){
  if(w<=0||h<=0)return;
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
}
function face(c,x,y,s,{time=0,look=0,mood='wist',warm=0,female=false}={}){
  const palette=female?F:P,head=female?FEMALE_HEAD:HEAD;
  const colors={h:palette.hair,m:palette.hairMid,l:palette.hairLight,s:palette.skin,d:palette.skinShade,L:palette.skinLight};
  const R=(rx,ry,w,h,col)=>rect(c,x+rx*s,y+ry*s,w*s,h*s,col);
  for(let ry=0;ry<head.length;ry++)for(let rx=0;rx<head[ry].length;rx++){
    const col=colors[head[ry][rx]];if(col)R(rx,ry,1,1,col);
  }
  // Every facial feature is clipped to skin, never painted over fringe or side hair.
  const feature=(rx,ry,w,h,col)=>{
    for(let yy=ry;yy<ry+h;yy++)for(let xx=rx;xx<rx+w;xx++){
      if('sdL'.includes(head[yy]?.[xx]||'.'))R(xx,yy,1,1,col);
    }
  };
  const blink=((time+(female?73:0))%241+241)%241>233;
  // A single vertical stroke per eye avoids the old L-shaped eyelid/pupil cluster.
  // Eyes, nose, cheeks and mouth share a single face axis at x = 8 + turn.
  // Keep the lip two pixels wide so its center matches the half-pixel eye midpoint.
  const turn=look<-.3?-1:look>.3?1:0;
  for(const ex of [5+turn,10+turn]){
    if(blink){feature(ex,9,1,1,'#634c4c');continue;}
    feature(ex,8,1,2,female?'#49373b':'#333039');
  }
  // Subdued cheek and lip colors keep tiny faces readable, without white eye blocks.
  if(female||mood==='smile'){
    feature(4+turn,10,1,1,'#d79a89');feature(11+turn,10,1,1,'#d79a89');
  }
  feature(8+turn,10,1,1,palette.skinLight);
  feature(7+turn,11,2,1,mood==='smile'?'#a76c63':'#b48172');
  if(warm>.45){R(12,3,1,2,female?'#a17a6e':'#687c89');}
}
export function drawPixelHead(c,cx,cy,hu,options={}){
  const s=hu/15;face(c,Math.round(cx-7.5*s),Math.round(cy-7*s),s,options);
}
export function drawPixelCharacter(c,cx,footY,p,options={}){
  const {time=0,walk=null,knock=0,look=0,mood='wist',warm=.2,seated=false,kneeling=false,dangle=false,noLegs=false,climbing=false}=options;
  const s=pixelScale(p),moving=walk!==null&&!seated&&!kneeling;
  const stride=moving?Math.sin(walk):0,bob=moving&&Math.abs(stride)>.8?1:0;
  // A seated anchor is the seat surface, exactly under the thighs and coat hem.
  // Kneeling uses the ground under the folded shins. Climbing supplies its own lift.
  const x=Math.round(cx-12*s),y=Math.round(footY-(seated?28:kneeling?31:40)*s-(climbing?0:bob*s));
  const R=(rx,ry,w,h,col)=>rect(c,x+rx*s,y+ry*s,w*s,h*s,col);
  if(!seated){c.save();c.globalAlpha*=.28;rect(c,cx-8*s,footY,17*s,s,P.ink);c.restore();}
  if(!noLegs){
    if(seated){
      // Thighs extend across the seat before the knees turn down.
      const shin=dangle?10:6;
      R(7,25,11,3,P.ink);R(8,26,9,2,P.pantsLight);
      // Head turns do not move the knees out from beneath the thighs.
      for(const knee of [8,14]){
        R(knee,28,4,shin,P.pants);R(knee,28,1,shin,P.pantsLight);
        R(knee-1,28+shin,6,2,P.ink);R(knee-1,29+shin,6,1,P.sole);
      }
    }else if(kneeling){
      // Folded lower legs rest on the floor instead of dangling through it.
      R(7,26,4,4,P.pants);R(13,26,4,4,P.pantsLight);
      R(4,29,8,2,P.pants);R(13,29,8,2,P.pants);
      R(3,30,5,1,P.sole);R(18,30,4,1,P.sole);
    }else{
      for(const side of [-1,1]){
        const lx=side<0?7:13,step=Math.round(side*stride*2),lift=moving&&side*Math.cos(walk)>.55?1:0;
        R(lx,26,4,7,P.pants);R(lx+step,32,4,6-lift,P.pants);
        R(lx+step+(side<0?1:2),33,1,4-lift,P.pantsLight);
        R(lx+step,38-lift,6,2,P.ink);R(lx+step,39-lift,6,1,P.sole);
      }
    }
  }
  // Shoulder line meets the jaw. Taper the chest into the waist, then flare the hem.
  R(6,14,12,2,P.ink);R(5,16,14,5,P.ink);R(6,21,12,5,P.ink);
  R(5,26,14,seated||kneeling?2:3,P.ink);
  R(7,16,10,10,P.coat);R(6,17,3,8,P.coatDark);R(16,17,2,9,P.coatLight);
  R(7,26,5,2,P.coat);R(13,26,4,2,P.coatLight);
  R(10,15,5,7,P.shirt);R(11,14,3,1,P.skinShade);
  // Short lapels, center fastening and two subdued buttons.
  R(7,15,3,2,P.coatLight);R(8,17,2,2,P.seam);R(9,19,1,2,P.coatLight);
  R(15,15,2,3,P.seam);R(14,18,2,2,P.coatLight);R(13,20,1,8,P.coatDark);
  R(14,23,1,1,'#999789');R(14,26,1,1,'#999789');
  R(7,24,3,1,P.ink);R(16,24,2,1,P.seam);
  // Hands finish around the hip; the arms counter-swing with the walking legs.
  const swing=moving?Math.round(stride):0;
  R(4,16,3,7,P.coatDark);R(4+swing,22,3,3,P.coat);R(5+swing,25,2,2,P.skinShade);
  if(knock>.06){
    const reach=Math.round(knock*5),hy=18-Math.round(knock*3);
    R(18,16,3,6,P.ink);R(18,17,2,4,P.coatLight);
    R(19,hy+3,4,3,P.coat);R(21,hy+1,3+reach,3,P.coatLight);
    R(23+reach,hy,2,3,P.skin);R(23+reach,hy,1,1,P.skinLight);
  }else if(seated||kneeling){
    R(18,17,3,6,P.coatLight);R(16,23,4,3,P.coat);R(13,25,5,2,P.skin);
  }else{
    R(18,16,3,7,P.ink);R(18,17,2,6,P.coatLight);
    R(18-swing,22,3,3,P.coat);R(18-swing,25,2,2,P.skin);
  }
  // Full-sized integer sprite: no fractional shrinking that stretches the neck.
  face(c,x+5*s,y,s,{time,look,mood,warm});
  if(warm>.45){R(20,18,1,4,'#a49f91');R(17,27,1,1,'#9a9d96');}
}

// Companion shares the same face grid, body scale and seat anchor as the lead.
export function drawPixelCompanion(c,cx,footY,p,options={}){
  const {time=0,look=-1,mood='smile',warm=.6,seated=false,dangle=false,walk=null}=options;
  const s=pixelScale(p),stride=walk===null||seated?0:Math.sin(walk);
  const x=Math.round(cx-12*s),y=Math.round(footY-(seated?28:40)*s-(Math.abs(stride)>.8?s:0));
  const R=(rx,ry,w,h,col)=>rect(c,x+rx*s,y+ry*s,w*s,h*s,col);
  const dress='#a77879',shade='#795963',light='#c09691',knit='#c8b69e',knitShade='#9d8e85';
  // Layered chestnut hair behind the shoulders, tapered into separate locks.
  R(5,6,15,16,F.hair);R(4,9,3,12,F.hair);R(19,9,3,13,F.hair);
  R(5,11,2,11,F.hairMid);R(19,10,2,13,F.hairMid);
  R(5,20,3,4,F.hair);R(18,21,3,4,F.hair);R(6,15,1,7,F.hairLight);
  if(seated){
    // Two knees emerge from the skirt, with visible calves and ankle boots.
    for(const [lx,dy] of [[8,0],[14,-1]]){
      const shin=dangle?8:6;
      R(lx,29+dy,3,shin,F.skinShade);R(lx+1,30+dy,2,shin-2,F.skin);
      R(lx-1,29+dy+shin,5,3,'#44383f');R(lx-1,31+dy+shin,5,1,'#857b7a');
    }
  }else{
    for(const side of [-1,1]){
      const lx=(side<0?8:14)+Math.round(stride*side),lift=stride*side>.5?1:0;
      R(lx,30,3,8-lift,F.skinShade);R(lx+1,31,2,5-lift,F.skin);
      R(lx-1,37-lift,5,3,'#44383f');R(lx-1,39-lift,5,1,'#857b7a');
    }
  }
  // Cream cardigan over a muted rose dress; short neckline and fitted shoulders.
  R(7,14,11,3,F.hair);R(7,16,11,8,knitShade);R(8,16,9,7,knit);
  R(11,14,3,1,F.skinShade);R(10,15,5,2,F.skin);
  R(10,17,5,7,dress);R(9,17,1,6,'#e1cfb1');R(15,17,1,6,'#e1cfb1');
  R(8,23,9,2,shade);R(11,23,3,1,'#b9a488');
  R(7,25,11,3,dress);R(6,28,13,seated?3:4,shade);
  R(8,25,2,seated?5:6,light);R(11,25,2,6,dress);R(15,26,2,seated?4:5,light);
  R(7,31,11,1,'#be9891');
  // Sleeves follow the shoulder; seated forearms meet across the lap.
  R(5,16,3,6,knitShade);R(6,17,2,5,knit);
  R(18,16,3,6,knitShade);R(18,17,2,5,knit);
  if(seated){
    R(6,22,4,3,knit);R(16,22,4,3,knit);R(9,24,4,2,F.skinShade);R(12,24,4,2,F.skin);
  }else{
    const swing=Math.round(stride);
    R(5+swing,22,3,3,knit);R(6+swing,25,2,2,F.skinShade);
    R(18-swing,22,3,3,knit);R(18-swing,25,2,2,F.skin);
  }
  face(c,x+5*s,y,s,{time,look,mood,warm,female:true});
  // A small brass hair clasp and narrow highlights describe material, not sparkle.
  R(18,5,1,3,'#c8ad80');R(18,5,1,1,'#ead4a5');
}
