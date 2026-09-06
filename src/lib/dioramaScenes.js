import { masonry, timber, plaster, castShadow, wetPath, puddles, quadPoint, windowLight } from './surfaceMaterials.js';
import { chairLayout, pixelScale, seatedFootDrop } from './actorLayout.js';
// Procedural miniature sets. Pixel geometry and display-resolution light are separate.
const hash=n=>{const v=Math.sin(n*127.1+31.7)*43758.5453;return v-Math.floor(v);};
const rect=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
const poly=(c,pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fill();};
const line=(c,x,y,X,Y,col,width=1)=>{c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(Math.round(x)+.5,Math.round(y)+.5);c.lineTo(Math.round(X)+.5,Math.round(Y)+.5);c.stroke();};
const SETS=new Set(['street','alley','citywalk','neon','house','dawn','room','storm']);
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
function glow(c,x,y,r,color,alpha=1){
 c.save();c.globalAlpha*=alpha;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
}
function window(c,x,y,w,h,lit=true){
 rect(c,x-3,y-3,w+6,h+7,'#1c2c37');
 // Recessed reveal: stone lintel, a lit left bevel and deep top/right occlusion.
 rect(c,x-3,y-3,w+6,1,'#a29f8a');rect(c,x-2,y-1,1,h+1,'#797e74');
 rect(c,x+w+1,y-1,2,h+3,'#182938');
 const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,lit?'#af7047':'#354f63');g.addColorStop(1,lit?'#ffe2a2':'#597284');c.fillStyle=g;c.fillRect(x,y,w,h);
 rect(c,x,y,w*.16,h,'#6d5852');rect(c,x+w*.82,y,w*.18,h,'#806451');
 rect(c,x+w*.48,y,1,h,'#463c39');rect(c,x,y+h*.48,w,1,'#463c39');
 rect(c,x-3,y+h+1,w+6,2,'#9c9a8d');rect(c,x-2,y+h+3,w+5,2,'#263440');
 // Curtain folds, thin glass reflections and small objects remain inside the reveal.
 for(let k=1;k<3;k++)rect(c,x+k,y,1,h,'#927050');
 rect(c,x+w*.65,y+h*.82,w*.12,h*.18,'#705449');
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
 poly(c,[[x+w*.22,y+1],[x+w*.3,y+1],[x+w*.6,y+h*.45],[x+w*.52,y+h*.45]],lit?'rgba(255,237,181,.15)':'rgba(169,205,215,.22)');
 rect(c,x+w*.67,y+2,w*.04,h*.31,'rgba(235,229,196,.18)');
 c.restore();
 line(c,x-3,y+h+1,x+w+3,y+h+1,'#beb6a0',.6);
}
function wall(c,x,y,w,h,seed=0,morning=false){
 masonry(c,x,y,w,h,{seed,morning,warm:seed%3===2});
}
// Bilinear masonry on receding walls; joints follow the wall's perspective.
function sideWall(c,points,rows,cols,morning=false){
 const at=(u,v)=>quadPoint(points,u,v);
 poly(c,points,morning?'#535c65':'#243a4a');
 c.save();c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();
 for(let row=0;row<rows;row++)for(let col=-1;col<cols;col++){
  const u=(col+(row%2)*.5)/cols,v=row/rows,gap=.055,n=hash(row*39+col*17);
  const a=u+gap/cols,b=u+(1-gap)/cols,t=v+gap/rows,d=v+(1-gap)/rows;
  const chip=(.025+n*.035)/cols;
  poly(c,[at(a+chip,t),at(b-chip,t),at(b,t+.06/rows),at(b,d-.04/rows),at(a,d),at(a,t+.1/rows)],(morning?['#657076','#777b79','#606d70','#858779']:['#344b5c','#455b66','#304757','#52646a'])[Math.floor(n*4)]);
  poly(c,[at(a+chip,t),at(b-chip,t),at(b-.03/cols,t+.13/rows),at(a+.03/cols,t+.13/rows)],morning?'rgba(209,203,166,.27)':'rgba(159,188,192,.22)');
  poly(c,[at(a,d-.15/rows),at(b,d-.15/rows),at(b,d),at(a,d)],'rgba(12,25,35,.3)');
  for(let k=0;k<2;k++){
   const q=hash(row*31+col*17+k),uu=a+(b-a)*(.1+q*.6),vv=t+(d-t)*(.25+hash(k+row)*.45);
   poly(c,[at(uu,vv),at(uu+.14/cols,vv),at(uu+.12/cols,vv+.06/rows),at(uu,vv+.06/rows)],k?'rgba(164,179,173,.16)':'rgba(15,27,35,.23)');
  }
 }
 c.restore();
}
function drainpipe(c,x,top,bottom){
 line(c,x-3,top,x,top+4,'#192d3c',2);line(c,x,top+4,x,bottom-3,'#1b303e',2);
 line(c,x-.6,top+5,x-.6,bottom-4,'#7d9095',.65);line(c,x,bottom-3,x+3,bottom,'#8b9898');
 for(let yy=top+10;yy<bottom-5;yy+=18)rect(c,x-1,yy,3,1,'#8c9999');
}
function awning(c,x,y,w,h,color){
 poly(c,[[x,y],[x+w,y],[x+w+4,y+h],[x-4,y+h]],'#182d3c');
 for(let i=0;i<8;i++){
  const a=x+w*i/8,b=x+w*(i+1)/8;
  poly(c,[[a,y+1],[b,y+1],[b+4,y+h-1],[a-4,y+h-1]],i%2?'#777a73':color);
 }
 rect(c,x-4,y+h,w+8,2,'#273f4c');line(c,x-3,y+h+1,x+w+3,y+h+1,'#a4a89b',.6);
}
function roof(c,x,y,w,depth,morning){
 const slope=w*.18;
 const outline=[[x-7,y],[x+slope,y-depth],[x+w+slope+5,y-depth],[x+w+8,y]];
 poly(c,outline,'#203044');
 c.save();c.beginPath();outline.forEach(([xx,yy],i)=>i?c.lineTo(xx,yy):c.moveTo(xx,yy));c.closePath();c.clip();
 // Overlapping filled slate tiles, with shallow bevels instead of a wire grid.
 for(let row=0;row<10;row++){
  const f=row/10,yy=y-depth+f*depth,left=x+slope*(1-f),th=depth/10;
  for(let col=-1;col<w/6+3;col++){
   const tx=left+col*6+(row%2)*3,seed=hash(row*97+col);
   const shade=morning?['#687886','#73818a','#56697c']:['#344d62','#405a6d','#2f455b'];
   const lip=.3+seed*.6;
   poly(c,[[tx+.2,yy],[tx+5.7,yy],[tx+5.6,yy+th-lip],[tx+4.6,yy+th-.25],[tx+.5,yy+th-.4],[tx,yy+th-1]],shade[Math.floor(seed*3)]);
   c.fillStyle=morning?'rgba(174,184,174,.45)':'rgba(133,165,177,.4)';c.fillRect(tx+.6,yy+th-1.1,4.3,.45);
   c.fillStyle='rgba(8,21,36,.23)';c.fillRect(tx,yy,.45,th);
   c.fillStyle='rgba(166,183,179,.16)';c.fillRect(tx+1+seed*2,yy+th*.4,1.8,.4);
   if(seed>.83)line(c,tx+3,yy+th*.3,tx+2.4,yy+th*.8,'rgba(13,31,45,.4)',.4);
  }
 }
 c.restore();line(c,x+slope,y-depth,x+w+slope,y-depth,'#879797',1);
 rect(c,x-7,y,w+15,2,'#182635');rect(c,x-5,y+2,w+10,1,'#788991');
 // A gutter and regularly spaced rafter ends give the eave physical thickness.
 for(let xx=x;xx<x+w;xx+=8){rect(c,xx,y+2,2,3,'#283943');rect(c,xx,y+2,1,1,'#96a49b');}
 line(c,x-6,y+1,x+w+7,y+1,'#9aa79d',.5);
}
function ground(c,w,h,horizon,morning){
 const g=c.createLinearGradient(0,horizon,0,h);g.addColorStop(0,morning?'#878983':'#485d6b');g.addColorStop(1,morning?'#535d66':'#213648');c.fillStyle=g;c.fillRect(0,horizon,w,h-horizon);
 // Rounded, chipped cobbles grow toward the camera; subdued joints avoid visual clutter.
 let prev=horizon;
 for(let row=1;row<=34;row++){
  const f=row/34,y=horizon+(h-horizon)*f*f,dy=y-prev,size=3+f*12;
  for(let col=-1;col<w/size+1;col++){
   const x=col*size+(row%2)*size*.5,n=hash(row*61+col*7),inset=.15+f*.22;
   const top=prev+.4,bottom=y-.4,left=x+inset,right=x+size-inset,ch=Math.min(.65,dy*.12);
   c.beginPath();c.moveTo(left+ch,top);c.lineTo(right-ch,top);c.lineTo(right,top+ch);c.lineTo(right-.5,bottom-ch);c.lineTo(right-ch,bottom);c.lineTo(left+ch,bottom);c.lineTo(left,bottom-ch);c.lineTo(left,top+ch);c.closePath();
   c.fillStyle=(morning?['#83887d','#909083','#748080','#969183']:['#52626a','#5a686d','#465963','#626e70'])[Math.floor(n*4)];c.fill();
   c.strokeStyle=morning?'rgba(207,199,167,.27)':'rgba(164,190,196,.21)';c.lineWidth=.45;c.beginPath();c.moveTo(left+ch,top+.3);c.lineTo(right-ch,top+.3);c.stroke();
   if(dy>2){
    c.fillStyle='rgba(17,30,37,.2)';c.fillRect(left+.4,bottom-.55,size-inset*2-.7,.45);
    for(let k=0;k<3;k++){const q=hash(col*13+row*5+k);c.fillStyle=k%2?'rgba(160,164,144,.16)':'rgba(14,30,39,.13)';c.fillRect(left+q*size*.7,top+dy*(.25+q*.4),1+q*size*.22,.45);}
    if(n>.86){line(c,left+size*.4,top,left+size*.53,top+dy*.6,'rgba(13,29,38,.4)',.45);}
   }
  }prev=y;
 }

}
function sky(c,w,h,morning){
 const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,morning?'#414f72':'#101f35');g.addColorStop(.65,morning?'#bd9da1':'#334c62');g.addColorStop(1,morning?'#ead4b0':'#82929a');c.fillStyle=g;c.fillRect(0,0,w,h);
 if(morning)glow(c,w*.78,h*.55,w*.4,'rgba(255,212,153,.6)');
 else{glow(c,w*.72,h*.2,w*.15,'rgba(153,198,220,.15)');rect(c,w*.72,h*.2,4,5,'#d9e0d5');}
 c.save();c.filter='blur(1.2px)';
 for(let layer=0;layer<3;layer++){
  const base=h*(.65+layer*.12),bw=12+layer*11;
  for(let i=-1;i<w/bw+1;i++){
   const bh=h*(.09+hash(i+layer*91)*.22),x=i*bw;
   rect(c,x,base-bh,bw-1,bh,['#526477','#40566c','#30485d'][layer]);
   poly(c,[[x-2,base-bh],[x+bw*.5,base-bh-7],[x+bw+2,base-bh]],['#5a6b7b','#4a5c70','#394d62'][layer]);
   for(let wy=base-bh+5;wy<base-3;wy+=7)for(let wx=x+4;wx<x+bw-2;wx+=6)if(hash(wx+wy*7)>.72)rect(c,wx,wy,2,3,'#b8b39b');
  }
 }
 c.restore();
}
function homeSet(c,w,h,morning){
 const gy=h*.69,x=w*.24,y=h*.35,fw=w*.4,fh=gy-y,side=w*.13,rise=h*.065;
 sky(c,w,h*.78,morning);ground(c,w,h,h*.56,morning);
 // An uphill passage and its arch put the courtyard inside a larger neighbourhood.
 for(let i=0;i<9;i++){
  const sy=h*.51+i*h*.019,sw=w*(.065+i*.009),sx=w*.87-sw*.5;
  rect(c,sx,sy,sw,h*.019,morning?'#767d77':'#455963');line(c,sx,sy,sx+sw,sy,morning?'#b7b49d':'#82918f',.7);
 }
 const archX=w*.79,archY=h*.28,archW=w*.19,archH=h*.34;
 // Two piers and a semicircular ring leave the opening transparent to the staircase.
 wall(c,archX,archY+archW*.5,archW*.2,archH,22,morning);
 wall(c,archX+archW*.8,archY+archW*.5,archW*.2,archH,23,morning);
 c.save();c.beginPath();c.arc(archX+archW*.5,archY+archW*.5,archW*.5,Math.PI,0);c.arc(archX+archW*.5,archY+archW*.5,archW*.3,0,Math.PI,true);c.closePath();c.clip();
 wall(c,archX,archY,archW,archW*.5,26,morning);c.restore();
 for(let i=0;i<=10;i++){const a=Math.PI+i*Math.PI/10;line(c,archX+archW*.5+Math.cos(a)*archW*.31,archY+archW*.5+Math.sin(a)*archW*.31,archX+archW*.5+Math.cos(a)*archW*.49,archY+archW*.5+Math.sin(a)*archW*.49,'#364650',.65);}
 for(const pierX of [archX,archX+archW*.8])rect(c,pierX-2,archY+archW*.5-2,archW*.2+4,3,morning?'#a7a58e':'#798984');
 // A cropped neighbouring house frames the left side without covering the approach.
 wall(c,-w*.055,h*.32,w*.22,h*.37,8,morning);
 plaster(c,0,h*.36,w*.145,h*.2,morning);
 timber(c,w*.025,h*.35,3,h*.25,true,3);timber(c,0,h*.57,w*.17,3);
 roof(c,-w*.04,h*.32,w*.205,h*.135,morning);
 window(c,w*.035,h*.405,w*.065,h*.105,true);
 // Raised terrace: a stone retaining face with an open flight of steps.
 const terrace=h*.77,stairL=w*.405,stairR=w*.685;
 wall(c,0,terrace,stairL,h*.085,41,morning);wall(c,stairR,terrace,w-stairR,h*.085,43,morning);
 rect(c,0,terrace-2,stairL,3,morning?'#b5b29a':'#89968e');rect(c,stairR,terrace-2,w-stairR,3,morning?'#b5b29a':'#89968e');
 for(let i=0;i<5;i++){
  const sy=terrace+i*h*.017,left=stairL-i*w*.006,right=stairR+i*w*.006;
  rect(c,left,sy,right-left,h*.017,morning?'#6e7673':'#3d515f');
  rect(c,left,sy,right-left,h*.006,morning?'#b3af96':'#899790');
  for(let k=1;k<6;k++)line(c,left+(right-left)*k/6,sy,left+(right-left)*k/6,sy+h*.013,'rgba(27,41,46,.25)',.5);
 }
 // Four panes cast a warm pool onto the terrace; the facade later occludes its origin.
 const lightL=x+fw*.105,lightR=lightL+fw*.27;
 windowLight(c,[[lightL,gy],[lightR,gy],[lightR+w*.075,terrace],[lightL-w*.09,terrace]],{strength:morning?.18:.43});
 // Each house plane has its own illumination; mixed plaster/timber replaces uniform brick.
 sideWall(c,[[x+fw,y],[x+fw+side,y-rise],[x+fw+side,gy-rise],[x+fw,gy]],Math.round(fh/4),6,morning);
 wall(c,x,y,fw,fh,5,morning);
 plaster(c,x+4,y+3,fw-8,fh*.49,morning);
 timber(c,x+fw*.025,y+2,3,fh*.64,true,5);timber(c,x+fw*.49,y+2,3,fh*.58,true,8);
 timber(c,x+fw*.94,y+2,3,fh*.72,true,9);timber(c,x,y+fh*.5,fw,3,false,11);
 // Shallow diagonal brace and its cast shadow describe the half-timber construction.
 line(c,x+fw*.05,y+5,x+fw*.27,y+fh*.48,'#3f4443',2);line(c,x+fw*.05-1,y+5,x+fw*.27-1,y+fh*.48,'#8d8973',.6);
 poly(c,[[x+fw-3,y],[x+fw+side+4,y-rise],[x+fw+fw*.18,y-h*.18]],'#243749');
 roof(c,x,y,fw,h*.18,morning);
 // A dormer interrupts the roof silhouette and adds a second architectural scale.
 const dormX=x+fw*.28,dormY=y-h*.11,dormW=fw*.26,dormH=h*.085;
 castShadow(c,[[dormX,dormY+dormH],[dormX+dormW,dormY+dormH]],[x-w*.3,y-h*.3],.22,.28);
 plaster(c,dormX,dormY,dormW,dormH,morning);
 poly(c,[[dormX-2,dormY],[dormX+dormW*.5,dormY-h*.05],[dormX+dormW+2,dormY]],morning?'#777b76':'#4d6168');
 line(c,dormX-3,dormY,dormX+dormW*.5,dormY-h*.05,'#a4aa9b',1.4);line(c,dormX+dormW*.5,dormY-h*.05,dormX+dormW+3,dormY,'#718990',1.4);
 window(c,dormX+dormW*.28,dormY+3,dormW*.44,dormH*.62,true);
 wall(c,x+fw*.12,y-h*.24,fw*.075,h*.14,12,morning);rect(c,x+fw*.12-2,y-h*.24,fw*.075+4,3,'#a4a19a');
 for(let yy=y+5;yy<gy;yy+=7){rect(c,x,yy,5,3,'#90968a');rect(c,x+fw-5,yy,5,3,'#6c7e80');}
 // Deep window reveals, shutters and a small tiled canopy over the entrance.
 const wx=x+fw*.105,wy=y+fh*.24,ww=fw*.27,wh=fh*.4;
 window(c,wx,wy,ww,wh);
 for(const sx of [wx-8,wx+ww+3]){timber(c,sx,wy,5,wh,true,15);for(let yy=wy+3;yy<wy+wh;yy+=4)line(c,sx,yy,sx+5,yy,'#9b9680',.5);}
 const dx=x+fw*.64,dy=y+fh*.19,dw=fw*.22,dh=gy-dy;
 rect(c,dx-4,dy-4,dw+8,dh+4,'#182a35');wall(c,dx-7,dy-6,5,dh+6,15,morning);wall(c,dx+dw+2,dy-6,5,dh+6,16,morning);
 rect(c,dx-6,dy-7,dw+12,3,'#a5a38c');rect(c,dx-2,dy,dw+4,dh,'#8b7d65');
 castShadow(c,[[dx-8,dy-4],[dx+dw+8,dy-4]],[x-w*.4,y-h*.7],.23,.25);
 roof(c,dx-3,dy-6,dw+6,h*.026,morning);
 timber(c,dx-6,dy-3,2,dh*.3,true);timber(c,dx+dw+4,dy-3,2,dh*.3,true);
 for(let i=0;i<3;i++){rect(c,dx-6-i*2,gy+i*2,dw+12+i*4,2,'#65736f');line(c,dx-6-i*2,gy+i*2,dx+dw+6+i*2,gy+i*2,'#a8ad98',.65);}
 const lx=dx+dw+fw*.095,ly=dy+fh*.22;
 rect(c,lx-4,ly-5,8,10,'#192e39');rect(c,lx-2,ly-4,4,7,'#ffdea0');line(c,lx,ly-9,lx,ly+6,'#263d46',.7);rect(c,lx-5,ly-7,10,2,'#a0997b');
 for(const u of [.25,.67]){
  const ax=x+fw+side*u,ay=y+fh*.28-rise*u,sw=side*.2,drop=rise*.2,sh=fh*.32;
  poly(c,[[ax-1,ay-2],[ax+sw+1,ay-drop-2],[ax+sw+1,ay-drop+sh+2],[ax-1,ay+sh+2]],'#172b38');
  poly(c,[[ax+1,ay],[ax+sw-1,ay-drop],[ax+sw-1,ay-drop+sh],[ax+1,ay+sh]],morning?'#809194':'#435f70');
  line(c,ax+sw*.5,ay-drop*.5,ax+sw*.5,ay+sh-drop*.5,'#233a44');line(c,ax,ay+sh*.5,ax+sw,ay+sh*.5-drop,'#243643');
  line(c,ax-2,ay+sh+2,ax+sw+2,ay+sh-drop+2,'#9aa79e');
 }
 drainpipe(c,x+fw+side-2,y-rise+3,gy-rise);
 // A shallow service hatch, worn doorstep and modest boot scraper locate the entrance.
 rect(c,x+fw*.14,gy-5,fw*.17,5,'#293943');
 for(let k=1;k<5;k++)line(c,x+fw*(.14+k*.034),gy-4,x+fw*(.14+k*.034),gy-1,'#737f79',.5);
 for(let k=0;k<7;k++){const q=hash(k*13);rect(c,dx-3+q*(dw+6),gy+1+k%2,1.6,.45,'#c1b9a1');}
 line(c,dx+dw+9,gy+4,dx+dw+15,gy+4,'#a3a993',.6);rect(c,dx+dw+9,gy+4,1,3,'#273b45');rect(c,dx+dw+15,gy+4,1,3,'#273b45');
 // Local occlusion stays attached to the eave and the wall/ground junction.
 const shade=c.createLinearGradient(0,y+2,0,y+14);shade.addColorStop(0,'rgba(13,26,34,.5)');shade.addColorStop(1,'rgba(13,26,34,0)');c.fillStyle=shade;c.fillRect(x,y+2,fw,12);
 rect(c,x,gy-2,fw,2,'#293b44');line(c,x-2,gy+2,x+fw+1,gy+2,'#8a9b95',.7);
 // Iron railing along the terrace throws slanting shadows across the stone.
 for(const [a,b] of [[w*.015,w*.18],[w*.78,w*.98]]){
  for(let rx=a;rx<b;rx+=w*.026){castShadow(c,[[rx,terrace-1],[rx+1,terrace-1]],[lx,ly],.25,.18);rect(c,rx,terrace-h*.08,1,h*.08,'#253b43');rect(c,rx,terrace-h*.08,1,1,'#a9af99');}
  line(c,a,terrace-h*.08,b,terrace-h*.08,'#81948b',1);
 }
 // Near-camera masonry frames the lower corners with a softly focused cap.
 c.save();c.filter='blur(.7px)';wall(c,-4,h*.95,w*.25,h*.1,32,morning);poly(c,[[-4,h*.95],[w*.05,h*.915],[w*.28,h*.94],[w*.25,h*.96]],'#6a7f81');wall(c,w*.9,h*.94,w*.12,h*.12,33,morning);c.restore();
 return {gy,door:{x:dx,y:dy,w:dw,h:dh},lights:[[wx+ww/2,wy+wh/2,ww*1.7],[lx,ly,fw*.4]],actorX:dx-13,actorY:gy+6,
  pools:[{x:w*.46,y:h*.91,rx:w*.17,ry:h*.027},{x:w*.69,y:h*.73,rx:w*.07,ry:h*.014},{x:w*.13,y:h*.88,rx:w*.075,ry:h*.018}]};
}
function streetSet(c,w,h,scene){
 const gy=h*.73;sky(c,w,h*.65,false);ground(c,w,h,h*.49,false);
 // A distant stair landing makes the vanishing point a reachable place.
 for(let i=0;i<7;i++){const sy=h*.44+i*h*.009,sw=w*(.08+i*.009);rect(c,w*.5-sw/2,sy,sw,h*.009,'#344b59');line(c,w*.5-sw/2,sy,w*.5+sw/2,sy,'#87948a',.55);}

 // Facades converge on a lit vanishing point; near buildings overlap the skyline.
 for(const side of [-1,1])for(let depth=0;depth<4;depth++){
  const f=(depth+1)/4,ww=w*(.06+f*.16),bh=h*(.15+f*.42),x=side<0?w*.43-w*.45*f-ww:w*.57+w*.45*f,base=h*.49+h*.19*f;
  wall(c,x,base-bh,ww,bh,depth+side*21);
  if((depth+(side>0?1:0))%2===0){
   plaster(c,x+2,base-bh+3,ww-4,bh*.45);
   timber(c,x+ww*.48,base-bh+2,2,bh*.47,true,depth);
   timber(c,x,base-bh*.51,ww,2,false,depth+5);
   line(c,x+2,base-bh*.95,x+ww*.4,base-bh*.53,'#514d45',2);
  }

  const inward=side<0?ww*.28:-ww*.28;
  sideWall(c,[[x+(side<0?ww:0),base-bh],[x+(side<0?ww:0)+inward,base-bh+bh*.15],[x+(side<0?ww:0)+inward,base-bh*.13],[x+(side<0?ww:0),base]],Math.max(5,Math.round(bh/5)),3);
  roof(c,x,base-bh,ww,bh*.12,false);
  for(let row=0;row<2;row++)for(let col=0;col<2;col++)window(c,x+ww*(.13+col*.46),base-bh+bh*(.19+row*.38),ww*.23,bh*.21,hash(depth+col*2+row+side)>.27);
  // Ground-floor storefronts and residential upper floors have different rhythms.
  if(depth%2===0){
   rect(c,x+ww*.08,base-bh*.34,ww*.84,bh*.3,'#172d3a');
   window(c,x+ww*.13,base-bh*.3,ww*.48,bh*.24,true);
   rect(c,x+ww*.69,base-bh*.31,ww*.17,bh*.31,'#3a494e');
   rect(c,x+ww*.71,base-bh*.28,ww*.13,bh*.15,'#a59a78');
   rect(c,x+ww*.72,base-bh*.11,1,2,'#d9c297');
   castShadow(c,[[x+ww*.03,base-bh*.32],[x+ww*.96,base-bh*.32]],[x-ww,base-bh*2],.12,.3);
   awning(c,x+ww*.05,base-bh*.4,ww*.9,bh*.08,scene==='neon'?'#6b5867':'#4b6970');
  }else{
   // A recessed door, lintel and a small balcony with thin ironwork.
   rect(c,x+ww*.38,base-bh*.26,ww*.25,bh*.26,'#1e303d');
   rect(c,x+ww*.4,base-bh*.24,ww*.21,bh*.24,'#52606a');
   rect(c,x+ww*.38-1,base-bh*.27,ww*.25+2,2,'#92978f');
   const ry=base-bh*.52;rect(c,x+ww*.08,ry,ww*.83,2,'#828e90');
   for(let k=0;k<7;k++)rect(c,x+ww*(.12+k*.12),ry-bh*.06,1,bh*.06,'#1c3241');
   rect(c,x+ww*.1,ry-bh*.06,ww*.8,1,'#859496');
  }
  drainpipe(c,x+ww*.95,base-bh+4,base);
  if(depth===1||depth===2){
   // Projecting iron bracket and an inset timber shop sign.
   const signX=x+ww*.87,signY=base-bh*.53;
   line(c,signX,signY-3,signX+ww*.25,signY-3,'#203441',1);
   line(c,signX,signY-8,signX+ww*.2,signY-3,'#60747b',.7);
   for(const dx of [.08,.2])line(c,signX+ww*dx,signY-3,signX+ww*dx,signY+2,'#89918a',.7);
   rect(c,signX+ww*.03,signY+1,ww*.24,bh*.1,'#202f3b');
   rect(c,signX+ww*.05,signY+2,ww*.2,bh*.1-2,'#8f795d');
   line(c,signX+ww*.1,signY+4,signX+ww*.2,signY+4,'#c9b797',.7);
  }
  // Thin floor cornices cast a contact shadow across the face.
  rect(c,x-1,base-bh*.48,ww+2,1,'#8b9594');rect(c,x,base-bh*.48+1,ww,2,'#2b404f');
  rect(c,x-2,base-2,ww+4,4,'#768792');
  if(depth===2){const color=scene==='neon'?'#f2a8a5':'#d7bc88';rect(c,x+ww*.1,base-bh*.14,ww*.8,3,color);}
 }
 // Pavement edges leading toward the central distant doorway.
 poly(c,[[w*.42,h*.49],[w*.18,h],[w*.13,h],[w*.405,h*.49]],'#6b7981');
 poly(c,[[w*.58,h*.49],[w*.89,h],[w*.85,h],[w*.565,h*.49]],'#7e8989');
 for(let i=0;i<9;i++){const f=i/9;line(c,w*.405-w*.275*f*f,h*.49+h*.51*f*f,w*.42-w*.24*f*f,h*.49+h*.51*f*f,'#182f41');}
 // Shop light lands on paving before furniture and lamps occlude the receiving plane.
 windowLight(c,[[w*.2,h*.67],[w*.29,h*.65],[w*.52,h*.85],[w*.31,h*.9]],{strength:.2});
 windowLight(c,[[w*.76,h*.61],[w*.84,h*.64],[w*.74,h*.86],[w*.58,h*.79]],{strength:.17});
 // Street furniture gives the empty space a believable scale.
 const bx=w*.19,by=h*.74,bw=w*.075,bh=h*.085;
 rect(c,bx,by-bh,bw,bh,'#655e54');
 for(let i=0;i<4;i++)line(c,bx+i*bw/4,by-bh,bx+i*bw/4,by,'#95846c');
 line(c,bx,by-bh,bx+bw,by,'#a09178',2);rect(c,bx-1,by-bh,bw+2,2,'#bdac8e');
 const drainX=w*.78,drainY=h*.87;
 poly(c,[[drainX,drainY],[drainX+w*.075,drainY],[drainX+w*.083,drainY+5],[drainX-3,drainY+5]],'#172d3d');
 for(let i=0;i<6;i++)line(c,drainX+i*w*.013,drainY,drainX-2+i*w*.014,drainY+5,'#7a8a8c');
 c.strokeStyle='#192e3e';c.lineWidth=1;c.beginPath();c.moveTo(0,h*.19);c.quadraticCurveTo(w*.45,h*.33,w,h*.13);c.stroke();
 // Lamp on the right side of the walking plane.
 const lx=w*.73,ly=h*.4;
 rect(c,lx,ly,2,gy-ly,'#172b38');rect(c,lx-2,gy-2,6,4,'#6c8289');line(c,lx,ly,lx-9,ly-4,'#738991');rect(c,lx-13,ly-5,8,7,'#253b47');rect(c,lx-11,ly-4,4,5,'#ffe6a7');
 // Contact shade beside the curbs; the walking lane remains readable.
 poly(c,[[w*.405,h*.49],[w*.13,h],[w*.1,h],[w*.4,h*.49]],'rgba(15,30,41,.22)');
 return {gy,lights:[[lx-9,ly, w*.2],[w*.19,h*.43,w*.13]],actorY:gy,actorX:w*.47,
  pools:[{x:w*.52,y:h*.84,rx:w*.12,ry:h*.032},{x:w*.73,y:h*.77,rx:w*.08,ry:h*.021},{x:w*.22,y:h*.95,rx:w*.14,ry:h*.025}]};
}
function roomSet(c,w,h,p){
 rect(c,0,0,w,h,'#323b4b');
 poly(c,[[0,0],[w*.68,h*.08],[w*.68,h*.65],[0,h*.78]],'#48505a');
 poly(c,[[w*.68,h*.08],[w,0],[w,h*.78],[w*.68,h*.65]],'#293c4d');
 // Timber floorboards fan out from the room's vanishing point.
 const floorTop=h*.65,vx=w*.62;
 c.save();c.beginPath();c.moveTo(0,h*.78);c.lineTo(w*.68,floorTop);c.lineTo(w,h*.78);c.lineTo(w,h);c.lineTo(0,h);c.closePath();c.clip();
 rect(c,0,h*.65,w,h*.35,'#655f5b');
 for(let i=-55;i<45;i++){
  const a=i*w*.075,b=(i+1)*w*.075,ta=vx+(a-vx)*.18,tb=vx+(b-vx)*.18;
  poly(c,[[ta,floorTop],[tb,floorTop],[b,h],[a,h]],['#756b60','#827263','#6f665e','#8a7766'][(i+60)%4]);
  line(c,ta,floorTop,a,h,'#3e4246',.6);
  for(let k=1;k<4;k++){const u=k/4,start=ta+(tb-ta)*u,end=a+(b-a)*u;c.strokeStyle=k%2?'rgba(198,165,121,.15)':'rgba(37,37,40,.18)';c.lineWidth=.45;c.beginPath();c.moveTo(start,floorTop);c.quadraticCurveTo((start+end)*.5+Math.sin(i*7+k)*2,(floorTop+h)*.5,end,h);c.stroke();}
  for(let j=0;j<3;j++){
   const f=.3+j*.24+(i%2)*.08,y=floorTop+(h-floorTop)*f;
   line(c,ta+(a-ta)*f,y,tb+(b-tb)*f,y,'#45464a',.6);
   line(c,ta+(a-ta)*f+2,y+2,tb+(b-tb)*f-2,y+2,'#aa9177',.45);
  }
 }
 c.restore();
 // Recessed wainscot panels and skirting follow the left wall's floor line.
 for(let x=0;x<w*.68;x+=w*.09){
  const base=h*.78-x/(w*.68)*h*.13,pw=w*.075;
  line(c,x,0,x,base,'#5a5c63',.6);
  poly(c,[[x+2,base-h*.21],[x+pw,base-h*.21-h*.013],[x+pw,base-3-h*.013],[x+2,base-3]],'#303e4b');
  line(c,x+3,base-h*.21+2,x+pw-1,base-h*.21-h*.013+2,'#758087',.6);
 }
 line(c,0,h*.56,w*.68,h*.43,'#a09583',2);
 line(c,0,h*.78,w*.68,h*.65,'#8b8c84',3);
 // Ceiling cornice and the wall junction describe the volume of the room.
 line(c,0,3,w*.68,h*.08+3,'#6f7377',1.6);
 line(c,w*.68,h*.08+3,w,3,'#506372',1.6);
 const corner=c.createLinearGradient(w*.65,0,w*.71,0);corner.addColorStop(0,'rgba(12,22,32,0)');corner.addColorStop(.5,'rgba(12,22,32,.28)');corner.addColorStop(1,'rgba(12,22,32,0)');c.fillStyle=corner;c.fillRect(w*.65,h*.08,w*.06,h*.57);
 // A framed night study and a shallow bookshelf give the wall a lived-in scale.
 const fx=w*.13,fy=h*.19;
 rect(c,fx-2,fy-2,w*.18+4,h*.19+4,'#1c2c3b');rect(c,fx,fy,w*.18,h*.19,'#958574');
 rect(c,fx+2,fy+2,w*.18-4,h*.19-4,'#344b60');
 poly(c,[[fx+3,fy+h*.15],[fx+w*.06,fy+h*.07],[fx+w*.11,fy+h*.14],[fx+w*.15,fy+h*.09],[fx+w*.17,fy+h*.17]],'#657b83');
 rect(c,fx+w*.12,fy+h*.04,3,3,'#d9c59f');
 const shelfX=w*.4,shelfY=h*.27;
 rect(c,shelfX-2,shelfY-3,w*.18+4,h*.26+5,'#24323e');rect(c,shelfX,shelfY,w*.18,h*.26,'#574f4b');
 for(let row=0;row<2;row++){
  const sy=shelfY+row*h*.125;
  for(let k=0;k<8;k++){
   const bookH=h*(.065+hash(k+row*13)*.035),xx=shelfX+2+k*w*.02;
   rect(c,xx,sy+h*.105-bookH,w*.014,bookH,['#8c7866','#556e79','#9b8e73','#596279'][k%4]);
   rect(c,xx,sy+h*.09,w*.014,1,'#b4a58a');
   rect(c,xx,sy+h*.105-bookH,Math.max(.5,w*.002),bookH,'rgba(226,206,168,.25)');
   if(k%3===1){rect(c,xx+1,sy+h*.073,w*.008,.5,'#c3b393');rect(c,xx+1,sy+h*.081,w*.008,.5,'#c3b393');}
  }
  rect(c,shelfX,sy+h*.108,w*.18,2,'#a49079');
  rect(c,shelfX,sy+h*.108+2,w*.18,1,'#302d30');
 }
 timber(c,shelfX-2,shelfY-3,2,h*.26+5,true,51);
 poly(c,[[shelfX+w*.18+2,shelfY-3],[shelfX+w*.19+3,shelfY-1],[shelfX+w*.19+3,shelfY+h*.26+6],[shelfX+w*.18+2,shelfY+h*.26+2]],'#35383b');
 const wx=w*.69,wy=h*.17,ww=w*.24,wh=h*.35;
 rect(c,wx-3,wy-3,ww+6,wh+6,'#152b3d');c.save();c.beginPath();c.rect(wx,wy,ww,wh);c.clip();sky(c,w,h*.58,false);c.restore();
 rect(c,wx+ww*.5,wy,2,wh,'#8c9393');rect(c,wx,wy+wh*.5,ww,2,'#8c9393');rect(c,wx-3,wy+wh,ww+7,3,'#a4a398');
 // Deep sill and gathered curtains, with folds widening naturally toward the hem.
 poly(c,[[wx-4,wy+wh],[wx+ww+4,wy+wh],[wx+ww+7,wy+wh+5],[wx-7,wy+wh+5]],'#9b9c90');
 rect(c,wx-7,wy+wh+5,ww+14,2,'#344551');
 line(c,wx-9,wy-6,wx+ww+9,wy-6,'#aea696',1);
 for(const side of [-1,1]){
  const edge=side<0?wx-3:wx+ww+3,depth=ww*.14;
  poly(c,[[edge-depth*.45,wy-4],[edge+depth*.45,wy-4],[edge+depth*.6,wy+wh+11],[edge-depth*.6,wy+wh+9]],'#5b6371');
  for(let k=0;k<5;k++){
   const sx=edge-depth*.4+k*depth*.2;
   line(c,sx,wy-3,edge+(sx-edge)*1.4,wy+wh+9,k%2?'#3d4c5e':'#8b8b91',k%2?1.1:.65);
  }
  line(c,edge-depth*.55,wy+wh*.66,edge+depth*.55,wy+wh*.66,'#b1a384',1);
 }
 // A woven runner, with a clean geometric border, sits on the floor plane.
 const rug=[[w*.48,h*.77],[w*.75,h*.73],[w*.87,h*.91],[w*.5,h*.98]];
 poly(c,rug,'#344959');
 c.save();c.beginPath();rug.forEach(([xx,yy],i)=>i?c.lineTo(xx,yy):c.moveTo(xx,yy));c.closePath();c.clip();
 for(let yy=h*.74;yy<h;yy+=1.6)line(c,w*.47,yy,w*.88,yy,'rgba(176,165,132,.12)',.45);
 c.restore();
 c.strokeStyle='#9b917b';c.lineWidth=1;c.beginPath();[[w*.5,h*.785],[w*.74,h*.75],[w*.84,h*.9],[w*.52,h*.955]].forEach(([xx,yy],i)=>i?c.lineTo(xx,yy):c.moveTo(xx,yy));c.closePath();c.stroke();
 // Cool window panes land on floorboards and rug; clip prevents spill onto walls.
 c.save();c.beginPath();[[0,h*.78],[w*.68,floorTop],[w,h*.78],[w,h],[0,h]].forEach(([xx,yy],i)=>i?c.lineTo(xx,yy):c.moveTo(xx,yy));c.closePath();c.clip();
 windowLight(c,[[w*.74,h*.69],[w*.94,h*.76],[w*.68,h*1.02],[w*.39,h*.92]],{cool:true,strength:.4});
 c.restore();
 // Furniture occludes the window's cool light; the desk lamp remains a local warm pool.
 castShadow(c,[[w*.19,h*.76],[w*.44,h*.72]],[w*.81,h*.35],.45,.25);
 const deskY=h*.69;poly(c,[[w*.13,deskY-8],[w*.39,deskY-15],[w*.47,deskY],[w*.19,deskY+8]],'#ac8f75');rect(c,w*.19,deskY+8,3,h*.16,'#403d42');rect(c,w*.43,deskY+1,3,h*.14,'#403d42');
 // Projected tabletop grain and a solid front apron.
 poly(c,[[w*.19,deskY+8],[w*.47,deskY],[w*.47,deskY+3],[w*.19,deskY+11]],'#635b51');
 for(let k=0;k<8;k++){const f=k/8;line(c,w*(.13+.06*f),deskY-8+16*f,w*(.39+.08*f),deskY-15+15*f,'rgba(102,77,54,.38)',.5);}
 for(let i=0;i<4;i++)rect(c,w*.2+i*3,deskY-19,2,10,['#b6a083','#6b8390','#997984','#d3bd92'][i]);
 const lx=w*.35,ly=deskY-28;rect(c,lx,ly,2,25,'#c1a88b');poly(c,[[lx-7,ly],[lx-3,ly-9],[lx+5,ly-9],[lx+9,ly]],'#ead2a1');rect(c,lx-4,deskY-4,10,2,'#bda685');
 // An open book and a ceramic cup sit on the tabletop, inside the lamp's pool.
 const bookX=w*.23,bookY=deskY-3,bw=w*.058;
 poly(c,[[bookX-1,bookY-1],[bookX+bw,bookY-3],[bookX+bw+4,bookY+3],[bookX+2,bookY+5]],'#3e4448');
 poly(c,[[bookX,bookY-2],[bookX+bw*.48,bookY-2],[bookX+bw*.55,bookY+3],[bookX+3,bookY+4]],'#d3c6a6');
 poly(c,[[bookX+bw*.48,bookY-2],[bookX+bw,bookY-4],[bookX+bw+3,bookY+2],[bookX+bw*.55,bookY+3]],'#b6ab92');
 for(let k=0;k<3;k++)line(c,bookX+3,bookY+k,bookX+bw*.4,bookY+k-.6,'#9a9480',.4);
 const cupX=w*.405,cupY=deskY-5;
 c.save();c.strokeStyle='#c6c6b0';c.lineWidth=1;c.beginPath();c.arc(cupX+4,cupY-2,2,Math.PI*1.5,Math.PI*.5);c.stroke();c.restore();
 rect(c,cupX,cupY-5,4,7,'#acbbb7');rect(c,cupX,cupY-5,1,6,'#d4dbbf');rect(c,cupX+1,cupY-5,2,1,'#586561');
 // The seat, hips and shoe soles share one sprite-scaled support geometry.
 const actorX=w*.59,actorP=p*1.1,seat=chairLayout(actorX,h*.82-seatedFootDrop(actorP),actorP),s=pixelScale(actorP);
 const {x:sx,y:seatY,w:sw,floorY}=seat;
 glow(c,actorX,floorY,sw*.8,'rgba(14,22,29,.2)');
 for(const legX of [sx+s,sx+sw-3*s]){
  rect(c,legX,seatY-seat.backHeight,2*s,floorY-seatY+seat.backHeight,'#455052');
  line(c,legX,seatY-seat.backHeight,legX,floorY,'#a6977f',.65);
 }
 for(let k=0;k<3;k++)rect(c,sx,seatY-seat.backHeight+k*4*s,sw,2*s,'#93846f');
 rect(c,sx,seatY,sw,seat.thickness,'#796e60');rect(c,sx,seatY,sw,s,'#b4a088');
 return {gy:floorY,pools:[],seat,actorX,actorY:seatY,lights:[[lx,ly,w*.35],[wx+ww/2,wy+wh/2,w*.2]]};
}
export function drawDiorama(c,A,scene,playing,reduced,actor){
 if(!SETS.has(scene))return false;
 const {w,h,px:p}=A.layout,t=A.t,home=scene==='house'||scene==='dawn',morning=scene==='dawn';
 // Static masonry is cached, avoiding thousands of primitive draws every frame.
 if(!A.diorama||A.diorama.scene!==scene||A.diorama.w!==w||A.diorama.h!==h){
  const canvas=document.createElement('canvas');canvas.width=w*2;canvas.height=h*2;const cc=canvas.getContext('2d');cc.scale(2,2);
  const set=home?homeSet(cc,w,h,morning):scene==='room'?roomSet(cc,w,h,p):streetSet(cc,w,h,scene);
  // Rebuilds dispose the preceding cache; no scene-sized buffers accumulate.
  if(A.diorama){A.diorama.canvas.width=0;A.diorama.canvas.height=0;}
  // Local light pools are baked into the set, with broad low-contrast bounce.
  cc.save();cc.globalCompositeOperation='screen';
  for(const [lx,ly,rr] of set.lights){glow(cc,lx,set.gy+8,rr*.9,'rgba(212,168,107,.12)');}
  cc.restore();
  puddles(cc,set.pools||[],set.lights,morning);
  // Reflect the actual architecture into the wet mask, then release the temporary copy.
  if(set.pools?.length){
   const reflection=document.createElement('canvas');reflection.width=canvas.width;reflection.height=canvas.height;
   reflection.getContext('2d').drawImage(canvas,0,0);
   cc.save();wetPath(cc,set.pools);cc.clip();cc.globalAlpha=.22;cc.translate(0,set.gy*1.6);cc.scale(1,-.6);
   cc.drawImage(reflection,0,0,w,h);cc.restore();reflection.width=0;reflection.height=0;
  }
  A.diorama={canvas,w,h,scene,...set};
 }
 const D=A.diorama;
 // The detailed backdrop is composited directly to the display canvas.
 c.clearRect(0,0,w,h);
 if(home){
  const d=D.door,open=smooth(A.doorOpen),leaf=Math.max(2,d.w*Math.cos(open*1.48));
  rect(c,d.x,d.y,d.w,d.h,'#b6875c');rect(c,d.x+d.w*.2,d.y+3,d.w*.65,d.h*.78,'#eac68a');rect(c,d.x+d.w*.4,d.y+d.h*.17,d.w*.3,d.h*.57,'#fff0bc');
  poly(c,[[d.x,d.y+d.h*.8],[d.x+d.w,d.y+d.h*.8],[d.x+d.w,d.y+d.h],[d.x,d.y+d.h]],'#8d6850');
  // Panel joinery follows the shrinking door leaf; details never protrude when open.
  c.save();c.beginPath();c.rect(d.x,d.y,leaf,d.h);c.clip();
  rect(c,d.x,d.y,leaf,d.h,'#364b4f');
  const leafScale=leaf/d.w;
  for(let k=1;k<7;k++)line(c,d.x+leaf*k/7,d.y+2,d.x+leaf*k/7,d.y+d.h-2,k%2?'#40565a':'#2b4248',.45);
  for(let i=0;i<2;i++){
   const top=d.y+4+i*d.h*.47,panelW=Math.max(1,leaf-6*leafScale);
   rect(c,d.x+3*leafScale,top,panelW,d.h*.39,'#71807a');
   rect(c,d.x+4*leafScale,top+1,Math.max(1,panelW-2*leafScale),d.h*.36,'#273c44');
   rect(c,d.x+5*leafScale,top+3,Math.max(1,panelW-3*leafScale),d.h*.33,'#40575b');
  }
  for(const f of [.13,.83])rect(c,d.x,d.y+d.h*f,2*leafScale,2,'#7d8575');
  rect(c,d.x+leaf-4*leafScale,d.y+d.h*.54,2*leafScale,5,'#877c5f');
  rect(c,d.x+leaf-3*leafScale,d.y+d.h*.56,2*leafScale,1,'#e1c588');
  c.restore();
  c.save();c.globalAlpha=open*.3;poly(c,[[d.x+leaf,D.gy+3],[d.x+d.w,D.gy+3],[d.x+d.w+w*.1,h],[d.x-w*.12,h]],'#f4cb8d');c.restore();
  if(playing&&!reduced)A.houseApproach=Math.min(1,A.houseApproach+(A.houseHurry?.012:.003));
 }
 // Reflections shimmer only inside the same wet-surface mask as the cached pools.
 if(D.pools?.length){
  c.save();wetPath(c,D.pools);c.clip();
  for(const pool of D.pools)for(let i=0;i<4;i++){
   const yy=pool.y-pool.ry*.5+i*pool.ry*.3,span=pool.rx*(.2+hash(i)*.3);
   c.globalAlpha=.08;rect(c,pool.x-span/2+Math.sin(t*.025+i)*2,yy,span,.5,'#b4ced3');
  }
  c.restore();
 }
 const approach=home?(morning||reduced?1:smooth(A.houseApproach)):1;
 if(playing&&!reduced)A.wanderer.walk+=.095;
 const x=home?D.actorX-(1-approach)*w*.19:scene==='room'||scene==='storm'?D.actorX:w*(.47+Math.sin(t*.002)*.11);
 const pose={walk:scene==='room'||scene==='storm'||reduced||home&&approach>.99?null:A.wanderer.walk,knock:home&&approach>.98?A.wanderer.knockArm:0,look:1,mood:morning?'smile':A.mood,warm:home?.85:.5,seated:scene==='room',kneeling:scene==='storm'};
 const actorP=p*1.1;
 // Ground shadow points away from the set's lamp, not a hard-coded direction.
 const light=D.lights[D.lights.length-1],shadowX=Math.max(-w*.14,Math.min(w*.14,(x-light[0])*.55));
 const supportY=D.seat?.floorY??D.actorY;
 c.save();c.globalAlpha=.27;poly(c,[[x-5,supportY],[x+6,supportY],[x+shadowX+3,supportY+h*.08],[x+shadowX-7,supportY+h*.07]],'#122332');c.restore();
 if(D.pools?.length){c.save();wetPath(c,D.pools);c.clip();c.translate(0,D.actorY*1.33);c.scale(1,-.33);c.globalAlpha=.16;actor(x,D.actorY,actorP,pose);c.restore();}
 actor(x,D.actorY,actorP,pose);
 if(scene==='room'){const s=pixelScale(actorP);rect(c,x+3*s,D.actorY-7*s,2*s,4*s,A.phoneGlow>.1?'#e4f4ec':'#849fa8');}
 if(!morning&&scene!=='room'){
  for(let i=0;i<(scene==='storm'?85:42);i++){
   const depth=.5+hash(i)*1.2,xx=(hash(i+71)*w-t*.14*depth+w*100)%w,yy=(hash(i+20)*h+t*depth)%(h+12)-8;
   c.save();c.globalAlpha=.16+depth*.12;line(c,xx,yy,xx-1,yy+2*depth,'#bdd2db');c.restore();
  }
  for(let i=0;i<12;i++){const ph=(t*.018+i*.17)%1;c.save();c.globalAlpha=(1-ph)*.25;rect(c,hash(i+3)*w,D.gy+hash(i+81)*(h-D.gy),2+ph*5,1,'#b7c9ce');c.restore();}
 }
 if(scene==='storm'&&!reduced&&Math.floor(t/140)%5===2){c.save();c.globalAlpha=.09;rect(c,0,0,w,h,'#e4eef6');c.restore();}
 return true;
}
export function compositeDioramaLight(c,A,width,height){
 const D=A.diorama;if(!D||D.scene!==A.sceneCur)return;
 const sx=width/D.w,sy=height/D.h;
 c.save();c.scale(sx,sy);c.globalAlpha=A.veil<=.01?1:1-Math.min(1,A.veil*1.1);c.globalCompositeOperation='screen';
 for(const [x,y,r] of D.lights){glow(c,x,y,r,'rgba(255,179,86,.23)');glow(c,x,y,r*.22,'rgba(255,224,163,.32)');}
 if(A.sceneCur==='dawn')glow(c,D.w*.82,D.h*.25,D.w*.58,'rgba(255,194,133,.28)');
 // Thin cool haze lies behind the focal ground plane; no full-frame blur.
 const haze=c.createLinearGradient(0,D.h*.35,0,D.h*.7);haze.addColorStop(0,'rgba(126,178,199,0)');haze.addColorStop(.5,'rgba(126,178,199,.08)');haze.addColorStop(1,'rgba(126,178,199,0)');c.fillStyle=haze;c.fillRect(0,D.h*.35,D.w,D.h*.35);
 c.globalCompositeOperation='source-over';
 c.restore();
}
