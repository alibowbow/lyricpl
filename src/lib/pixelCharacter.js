// One shared, code-authored sprite for every lyric scene and pose.
// 40 pixels tall: 14 head, 14 torso, 12 legs. Neck exposure is one pixel.
const P = {
  ink:'#151e2b', hair:'#192435', hairMid:'#304057', hairLight:'#4f647d',
  skin:'#e8b797', skinLight:'#f5cfaa', skinShade:'#b77e6c',
  coat:'#354357', coatDark:'#253244', coatLight:'#53667c', seam:'#718091',
  shirt:'#202936', pants:'#243044', pantsLight:'#46586e', sole:'#596779',
};
const HEAD = [
  '.....hhhhhh....',
  '...hhhhhhhhh...',
  '..hhmmmmmmhhh..',
  '.hhmmllllmmhhh.',
  '.hmmmmmhhmmmhh.',
  'hhmmmhhhshmmhhh',
  'hhhmmhhssshmhhh',
  '.hhhhsssssshhh.',
  '.hhssssssssshh.',
  '..dsssssLsssd..',
  '..dsssssssssd..',
  '...dsssssssd...',
  '....dsssssd....',
  '.....ddddd.....',
];
const COLORS={h:P.hair,m:P.hairMid,l:P.hairLight,s:P.skin,d:P.skinShade,L:P.skinLight};
function rect(c,x,y,w,h,color){
  if(w<=0||h<=0)return;
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
}
function face(c,x,y,s,{time=0,look=0,mood='wist',warm=0}={}){
  for(let ry=0;ry<HEAD.length;ry++)for(let rx=0;rx<HEAD[ry].length;rx++){
    const col=COLORS[HEAD[ry][rx]];if(col)rect(c,x+rx*s,y+ry*s,s,s,col);
  }
  const shift=look>.3?1:look<-.3?-1:0,blink=time%241>233;
  const R=(rx,ry,w,h,col)=>rect(c,x+rx*s,y+ry*s,w*s,h*s,col);
  for(const ex of [4+shift,9+shift]){
    R(ex,8,2,1,P.hairMid);
    if(blink||mood==='smile'){R(ex,9,2,1,P.ink);}
    else{R(ex+1,9,1,2,P.ink);R(ex,9,1,1,'#f9dfbc');}
    if(mood==='sad')R(ex,7,2,1,P.skinShade);
  }
  R(7+shift,11,2,1,mood==='smile'?'#975f57':'#ab7064');
  if(warm>.45){R(13,7,1,3,'#d6b292');R(12,3,1,2,'#87918f');}
}
export function drawPixelHead(c,cx,cy,hu,options={}){
  const s=hu/15;face(c,Math.round(cx-7.5*s),Math.round(cy-7*s),s,options);
}
export function drawPixelCharacter(c,cx,footY,p,options={}){
  const {time=0,walk=null,knock=0,look=0,mood='wist',warm=.2,seated=false,dangle=false,noLegs=false}=options;
  const s=Math.max(1,Math.round(p/3)),moving=walk!==null&&!seated;
  const stride=moving?Math.sin(walk):0,bob=moving&&Math.abs(stride)>.8?1:0;
  // For seated poses footY is the hip anchor used by the existing scene layouts.
  const x=Math.round(cx-12*s),y=Math.round(footY-(seated?27:40)*s-bob*s);
  const R=(rx,ry,w,h,col)=>rect(c,x+rx*s,y+ry*s,w*s,h*s,col);
  if(!seated){c.save();c.globalAlpha*=.28;rect(c,cx-8*s,footY,17*s,s,P.ink);c.restore();}
  if(!noLegs){
    if(seated){
      // Thighs extend across the seat before the knees turn down.
      const knee=look<0?4:15,shin=dangle?10:6;
      R(7,25,11,4,P.ink);R(8,26,9,2,P.pantsLight);
      R(knee,28,4,shin,P.pants);R(knee+5,28,4,shin-1,P.pants);
      R(knee,28,1,shin,P.pantsLight);R(knee+5,29,1,shin-2,P.pantsLight);
      R(knee-1,28+shin,6,2,P.ink);R(knee+4,27+shin,6,2,P.ink);
      R(knee-1,29+shin,6,1,P.sole);R(knee+4,28+shin,6,1,P.sole);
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
  R(5,26,14,seated?2:3,P.ink);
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
  }else if(seated){
    R(18,17,3,6,P.coatLight);R(16,23,4,3,P.coat);R(13,25,5,2,P.skin);
  }else{
    R(18,16,3,7,P.ink);R(18,17,2,6,P.coatLight);
    R(18-swing,22,3,3,P.coat);R(18-swing,25,2,2,P.skin);
  }
  // Full-sized integer sprite: no fractional shrinking that stretches the neck.
  face(c,x+5*s,y,s,{time,look,mood,warm});
  if(warm>.45){R(20,18,1,4,'#a49f91');R(17,27,1,1,'#9a9d96');}
}
