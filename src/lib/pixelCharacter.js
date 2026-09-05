// Code-authored pixel character. No raster assets or image requests.
const INK = '#141b30';
const HEAD = [
  '.....hhhhhhh.....',
  '...hhhhhhhhhhh...',
  '..hhhmmmmmmhhhh..',
  '.hhhmmllllmmhhhh.',
  '.hhmmllllmmmmhhh.',
  'hhhmmmmmhhmmmhhhh',
  'hhhmmhhhhhmmhhhhh',
  'hhhhhhsshhhsshhhh',
  '.hhhssssshsssshh.',
  '.hhssssssssssshh.',
  '.hsssssssssssssh.',
  '..sssssssssssss..',
  '..sdssssssssssd..',
  '...sdsssssssds...',
  '....sddddddds....',
  '.....sssssss.....',
  '.......sss.......',
];
const COLORS = { h: INK, m: '#34415d', l: '#657494', s: '#f3cda8', d: '#cc967d' };

function rect(c,x,y,w,h,color) {
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
}
function face(c,x,y,s,{time=0,look=0,mood='wist',warm=0}={}) {
  HEAD.forEach((row,ry)=>[...row].forEach((v,rx)=>{if(COLORS[v])rect(c,x+rx*s,y+ry*s,s,s,COLORS[v]);}));
  const shift=look>.3?1:look<-.3?-1:0;
  const blink=time%241>232;
  for(const ex of [5+shift,11+shift]) {
    if(blink||mood==='smile'){
      rect(c,x+(ex-1)*s,y+10*s,3*s,s,INK);
      if(mood==='smile'&&!blink)rect(c,x+ex*s,y+9*s,s,s,INK);
    } else {
      rect(c,x+ex*s,y+9*s,2*s,3*s,'#31354a');
      rect(c,x+ex*s,y+9*s,s,s,'#fff2cf');
      rect(c,x+(ex+1)*s,y+11*s,s,s,'#717186');
      if(mood==='sad')rect(c,x+(ex-1)*s,y+8*s,3*s,s,'#d5a38b');
    }
  }
  rect(c,x+(8+shift)*s,y+13*s,2*s,s,'#af726e');
  if(mood==='smile')rect(c,x+(9+shift)*s,y+14*s,s,s,'#af726e');
  if(warm>.45){rect(c,x+15*s,y+6*s,s,3*s,'#caad92');rect(c,x+14*s,y+3*s,s,2*s,'#bdac99');}
}

export function drawPixelHead(c,cx,cy,hu,options={}) {
  // Custom scene poses still use the same seventeen-pixel face.
  const s=hu/17;face(c,Math.round(cx-8.5*s),Math.round(cy-8*s),s,options);
}

export function drawPixelCharacter(c,cx,footY,p,options={}) {
  const {time=0,walk=null,knock=0,look=0,mood='wist',warm=.2,seated=false,dangle=false,noLegs=false}=options;
  const s=Math.max(1,Math.round(p/3));
  const stride=walk===null?0:Math.sin(walk);
  const bob=walk===null?0:Math.abs(stride)>.72?1:0;
  const x=Math.round(cx-12*s),y=Math.round(footY-(seated?28:41)*s-bob*s);
  const R=(rx,ry,w,h,col)=>rect(c,x+rx*s,y+ry*s,w*s,h*s,col);
  if(!seated){
    c.save();c.globalAlpha*=.35;rect(c,cx-11*s,footY,22*s,2*s,INK);c.restore();
  }
  if(!noLegs){
    const floor=seated?(dangle?43:34):40;
    for(const side of [-1,1]){
      const step=seated?0:Math.round(side*stride*2);
      const lift=walk!==null&&side*Math.cos(walk)>.5?1:0;
      const lx=side<0?7:13;
      R(lx,28,4,5,'#263047');R(lx+step,32,4,floor-32-lift,'#27324c');
      R(lx+step,33,1,Math.max(1,floor-34-lift),'#53617b');
      R(lx+step,floor-lift,6,2,INK);R(lx+step,floor+1-lift,6,1,'#68718a');
    }
  }
  // Coat silhouette, lapels, cuff, pocket and two single-pixel buttons.
  R(5,17,14,3,INK);R(4,20,16,11,INK);R(3,28,18,3,INK);
  R(6,19,12,11,'#3c4b68');R(5,22,3,8,'#2a3853');R(16,20,3,10,'#53617c');
  R(11,19,3,12,'#202d48');R(8,20,2,3,'#69758a');R(9,23,1,2,'#69758a');
  R(14,20,2,3,'#7c8290');R(14,25,1,1,'#c3b9a4');R(14,28,1,1,'#c3b9a4');
  R(6,27,3,1,'#19263e');R(4,21,3,7,'#303e59');R(5,27,3,2,'#3c4b68');
  if(knock>.06){
    // The arm lifts, holds at the door, and makes a small final wrist contact.
    const reach=Math.round(knock*5),hy=19-Math.round(knock*3);
    R(18,20,3,4,'#53617c');R(20,hy+2,3,3,'#53617c');R(21,hy,reach+1,3,'#64708a');
    R(22+reach,hy,2,3,'#f3cda8');R(23+reach,hy,1,1,'#fff0c5');
  }else if(seated){R(16,24,3,4,'#53617c');R(12,27,5,2,'#e3b995');}
  else{R(18,21,2,8,'#53617c');R(17,28,2,2,'#303e59');}
  // Scarf tail moves a pixel behind the gait; no smoothed vector curves.
  const tail=Math.round(Math.sin(time*.045-1)*.8);
  R(11,18,4,6,'#c5c1b5');R(12+tail,23,3,3,'#e5dac0');
  R(5,16,14,3,'#eee1bf');R(6,19,11,1,'#b1afa6');R(6,16,11,1,'#fff1cd');
  face(c,x+3*s,y, s,{time,look,mood,warm});
  if(warm>.45)R(19,23,1,6,'#d5b892');
}
