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
 rect(c,x-2,y-2,w+4,h+5,'#182332');rect(c,x-1,y-1,w+2,1,'#92918a');
 const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,lit?'#af7047':'#354f63');g.addColorStop(1,lit?'#ffe2a2':'#597284');c.fillStyle=g;c.fillRect(x,y,w,h);
 rect(c,x,y,w*.16,h,'#6d5852');rect(c,x+w*.82,y,w*.18,h,'#806451');
 rect(c,x+w*.48,y,1,h,'#463c39');rect(c,x,y+h*.48,w,1,'#463c39');
 rect(c,x-3,y+h+1,w+6,2,'#9c9a8d');rect(c,x-2,y+h+3,w+5,2,'#263440');
 // Curtain folds and an interior sill silhouette.
 for(let k=1;k<3;k++)rect(c,x+k,y,1,h,'#927050');
 rect(c,x+w*.65,y+h*.82,w*.12,h*.18,'#705449');
}
function wall(c,x,y,w,h,seed=0,morning=false){
 rect(c,x,y,w,h,morning?'#817878':'#4b535e');
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
 for(let yy=0;yy<h;yy+=5)for(let xx=-8;xx<w;xx+=12){
  const bx=x+xx+(yy%10?6:0),n=hash(xx+yy*53+seed);
  rect(c,bx,y+yy,11,4,(morning?['#847d7c','#958985','#706f75','#8d817b']:['#535965','#59606a','#414e5c','#616570'])[Math.floor(n*4)]);
  c.fillStyle=morning?'rgba(201,185,162,.22)':'rgba(142,160,169,.18)';c.fillRect(bx+.8,y+yy+.4,9.5,.45);
  if(n>.55){c.fillStyle='rgba(18,32,45,.18)';c.fillRect(bx+2+n*3,y+yy+2,3,.5);}

 }
 c.restore();
}
// Bilinear masonry on receding walls; joints follow the wall's perspective.
function sideWall(c,points,rows,cols,morning=false){
 const at=(u,v)=>{const [a,b,d,e]=points;return [(a[0]*(1-u)+b[0]*u)*(1-v)+(e[0]*(1-u)+d[0]*u)*v,(a[1]*(1-u)+b[1]*u)*(1-v)+(e[1]*(1-u)+d[1]*u)*v];};
 poly(c,points,morning?'#535c65':'#243a4a');
 c.save();c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();
 for(let row=0;row<rows;row++)for(let col=-1;col<cols;col++){
  const u=(col+(row%2)*.5)/cols,v=row/rows,gap=.07,n=hash(row*39+col*17);
  poly(c,[at(u+gap/cols,v+gap/rows),at(u+(1-gap)/cols,v+gap/rows),at(u+(1-gap)/cols,v+(1-gap)/rows),at(u+gap/cols,v+(1-gap)/rows)],(morning?['#657076','#70777a','#5d6870']:['#344b5c','#3b5260','#2c4354'])[Math.floor(n*3)]);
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
   c.fillStyle=shade[Math.floor(seed*3)];c.fillRect(tx,yy,5.5,th-.4);
   c.fillStyle=morning?'#9ba6a5':'#708792';c.fillRect(tx+.4,yy+th-1.2,4.7,.5);
   c.fillStyle='rgba(8,21,36,.3)';c.fillRect(tx,yy,.6,th);
  }
 }
 c.restore();line(c,x+slope,y-depth,x+w+slope,y-depth,'#879797',1);
 rect(c,x-7,y,w+15,2,'#182635');rect(c,x-5,y+2,w+10,1,'#788991');
}
function ground(c,w,h,horizon,morning){
 const g=c.createLinearGradient(0,horizon,0,h);g.addColorStop(0,morning?'#878983':'#485d6b');g.addColorStop(1,morning?'#535d66':'#213648');c.fillStyle=g;c.fillRect(0,horizon,w,h-horizon);
 // Rounded, chipped cobbles grow toward the camera; subdued joints avoid visual clutter.
 let prev=horizon;
 for(let row=1;row<=26;row++){
  const f=row/26,y=horizon+(h-horizon)*f*f,dy=y-prev,size=3+f*17;
  for(let col=-1;col<w/size+1;col++){
   const x=col*size+(row%2)*size*.5,n=hash(row*61+col*7),inset=.35+f*.4;
   const top=prev+.4,bottom=y-.4,left=x+inset,right=x+size-inset,ch=Math.min(1.5,dy*.22);
   c.beginPath();c.moveTo(left+ch,top);c.lineTo(right-ch,top);c.lineTo(right,top+ch);c.lineTo(right-.5,bottom-ch);c.lineTo(right-ch,bottom);c.lineTo(left+ch,bottom);c.lineTo(left,bottom-ch);c.lineTo(left,top+ch);c.closePath();
   c.fillStyle=(morning?['#77807f','#858883','#6c787d','#8a8a81']:['#405565','#4a5e6b','#354d60','#526570'])[Math.floor(n*4)];c.fill();
   c.strokeStyle=morning?'rgba(207,199,167,.27)':'rgba(164,190,196,.21)';c.lineWidth=.45;c.beginPath();c.moveTo(left+ch,top+.3);c.lineTo(right-ch,top+.3);c.stroke();
   if(n>.7&&dy>3){c.fillStyle='rgba(17,35,47,.15)';c.fillRect(left+size*.25,top+dy*.35,size*.28,.55);}
  }prev=y;
 }
 // Dark puddle interiors with thin sky-reflecting edges.
 for(let i=0;i<13;i++){
  const x=hash(i+48)*w,y=horizon+(h-horizon)*(.12+hash(i+9)*.87),s=6+hash(i+33)*w*.09;
  c.save();c.globalAlpha=.24;poly(c,[[x-s,y],[x+s*.8,y-1],[x+s,y+2],[x-s*.7,y+3]],'#172d3d');
  c.globalAlpha=.2;line(c,x-s*.7,y+3,x+s*.8,y+2,'#a9c4c9',.5);c.restore();
 }
}
function sky(c,w,h,morning){
 const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,morning?'#414f72':'#101f35');g.addColorStop(.65,morning?'#bd9da1':'#334c62');g.addColorStop(1,morning?'#ead4b0':'#82929a');c.fillStyle=g;c.fillRect(0,0,w,h);
 if(morning)glow(c,w*.78,h*.55,w*.4,'rgba(255,212,153,.6)');
 else{glow(c,w*.72,h*.2,w*.15,'rgba(153,198,220,.15)');rect(c,w*.72,h*.2,4,5,'#d9e0d5');}
 c.save();c.filter='blur(0.65px)';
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
 const gy=h*.72,x=w*.18,y=h*.31,fw=w*.48,fh=gy-y,side=w*.14,rise=h*.075;
 sky(c,w,h*.7,morning);ground(c,w,h,h*.58,morning);
 // Right-hand wall, foundation and eaves establish an actual solid building.
 sideWall(c,[[x+fw,y],[x+fw+side,y-rise],[x+fw+side,gy-rise],[x+fw,gy]],Math.round(fh/5),5,morning);
 wall(c,x,y,fw,fh,5,morning);
 poly(c,[[x+fw-3,y],[x+fw+side+4,y-rise],[x+fw+fw*.18,y-h*.13]],'#26364a');
 roof(c,x,y,fw,h*.13,morning);
 wall(c,x+fw*.18,y-h*.2,fw*.065,h*.13,12,morning);rect(c,x+fw*.18-2,y-h*.2,fw*.065+4,3,'#a4a19a');
 // Corner quoins and drainpipe.
 for(let yy=y+6;yy<gy;yy+=8){rect(c,x,yy,6,4,'#879092');rect(c,x+fw-5,yy,5,4,'#6c7981');}
 rect(c,x+fw-1,y+5,2,fh-5,'#172939');rect(c,x+fw-2,y+5,1,fh-5,'#8f9995');
 const wx=x+fw*.13,wy=y+fh*.25,ww=fw*.28,wh=fh*.37;
 window(c,wx,wy,ww,wh);
 // Foundation, a raised stoop and three shallow steps.
 rect(c,x-2,gy,fw+4,4,'#1b2b3b');rect(c,x-3,gy+4,fw+6,2,'#76838a');
 const dx=x+fw*.61,dy=y+fh*.19,dw=fw*.23,dh=gy-dy;
 rect(c,dx-5,dy-5,dw+10,dh+5,'#253240');rect(c,dx-4,dy-4,dw+8,3,'#afa696');
 rect(c,dx-3,dy,dw+6,dh,'#998c7c');rect(c,dx,dy,dw,dh,'#352e32');
 for(let i=0;i<3;i++){rect(c,dx-7-i*3,gy+i*3,dw+14+i*6,3,'#555e67');rect(c,dx-7-i*3,gy+i*3,dw+14+i*6,1,'#a4a59b');}
 const lx=dx+dw+fw*.09,ly=dy+fh*.15;
 line(c,lx,ly-8,lx,ly+5,'#152635',2);rect(c,lx-4,ly-5,8,9,'#172b39');rect(c,lx-2,ly-4,4,6,'#ffe4ab');rect(c,lx-5,ly-7,10,2,'#809391');
 rect(c,x+fw+side*.35,gy-rise*.65-12,side*.25,8,'#213649');rect(c,x+fw+side*.35+1,gy-rise*.65-11,side*.25-2,2,'#8f9fa2');
 // Weathered timber shutter, exposed hinges and a restrained house number.
 for(let side=0;side<2;side++){
  const sx=side?wx+ww+4:wx-9;
  rect(c,sx,wy,6,wh,'#354853');
  for(let yy=wy+2;yy<wy+wh;yy+=4)rect(c,sx+1,yy,4,1,'#6c7c7d');
 }
 rect(c,dx+dw+4,dy+2,8,5,'#233848');rect(c,dx+dw+6,dy+3,1,3,'#c1bb9d');rect(c,dx+dw+8,dy+3,2,1,'#c1bb9d');
 // The eave and foundation cast contact shadows over the textured masonry.
 const shade=c.createLinearGradient(0,y+5,0,y+fh*.22);shade.addColorStop(0,'rgba(9,23,35,.48)');shade.addColorStop(1,'rgba(9,23,35,0)');c.fillStyle=shade;c.fillRect(x,y+5,fw,fh*.22);
 // Front stoop handrail, recessed vent and side-wall utility fittings.
 for(const railX of [dx-8,dx+dw+8]){
  rect(c,railX,gy-10,1,16,'#213643');rect(c,railX-3,gy+1,1,9,'#304754');
  line(c,railX,gy-10,railX-3,gy+1,'#8d9c9c',1);
 }
 const ventX=x+fw*.15,ventY=gy-11;
 rect(c,ventX,ventY,fw*.18,5,'#1c303d');
 for(let vx=ventX+2;vx<ventX+fw*.18-1;vx+=3)rect(c,vx,ventY+1,1,3,'#6a7e86');
 drainpipe(c,x+fw+side-3,y-rise+4,gy-rise);
 // Narrow recessed windows on the return wall share its vanishing direction.
 for(const u of [.22,.65]){
  const ax=x+fw+side*u,ay=y+fh*.3-rise*u,sw=side*.2,drop=rise*.2,sh=fh*.3;
  poly(c,[[ax-1,ay-2],[ax+sw+1,ay-drop-2],[ax+sw+1,ay-drop+sh+2],[ax-1,ay+sh+2]],'#162c3b');
  poly(c,[[ax+1,ay],[ax+sw-1,ay-drop],[ax+sw-1,ay-drop+sh],[ax+1,ay+sh]],morning?'#7c9299':'#496571');
  line(c,ax+sw*.5,ay-drop*.5,ax+sw*.5,ay+sh-drop*.5,'#202f3c');
  line(c,ax,ay+sh*.5,ax+sw,ay+sh*.5-drop,'#243643');
  line(c,ax-2,ay+sh+2,ax+sw+2,ay+sh-drop+2,'#93a09e');
 }
 // Low boundary wall follows the stoop, leaving the door approach clear.
 wall(c,x-w*.12,gy-13,w*.1,18,41,morning);
 rect(c,x-w*.12-2,gy-15,w*.1+4,3,morning?'#a4aaa1':'#71858c');
 const postX=x-w*.12-1;rect(c,postX,gy-21,4,21,'#536976');rect(c,postX-1,gy-23,6,2,'#9aa59f');
 // Irregular damp stain under the sill, without random full-frame grain.
 c.save();c.globalAlpha=.12;
 for(let k=0;k<7;k++)rect(c,wx+k*ww/7,wy+wh+5,ww/10,3+hash(k+12)*8,'#172d39');
 c.restore();
 return {gy,door:{x:dx,y:dy,w:dw,h:dh},lights:[[wx+ww/2,wy+wh/2,ww*1.6],[lx,ly,fw*.32]],actorX:dx-13,actorY:gy+7};
}
function streetSet(c,w,h,scene){
 const gy=h*.73;sky(c,w,h*.65,false);ground(c,w,h,h*.49,false);
 // Facades converge on a lit vanishing point; near buildings overlap the skyline.
 for(const side of [-1,1])for(let depth=0;depth<4;depth++){
  const f=(depth+1)/4,ww=w*(.06+f*.16),bh=h*(.15+f*.42),x=side<0?w*.43-w*.45*f-ww:w*.57+w*.45*f,base=h*.49+h*.19*f;
  wall(c,x,base-bh,ww,bh,depth+side*21);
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
 return {gy,lights:[[lx-9,ly, w*.2],[w*.19,h*.43,w*.13]],actorY:gy,actorX:w*.47};
}
function roomSet(c,w,h){
 rect(c,0,0,w,h,'#323b4b');
 poly(c,[[0,0],[w*.68,h*.08],[w*.68,h*.65],[0,h*.78]],'#48505a');
 poly(c,[[w*.68,h*.08],[w,0],[w,h*.78],[w*.68,h*.65]],'#293c4d');
 // Timber floorboards fan out from the room's vanishing point.
 rect(c,0,h*.65,w,h*.35,'#655f5b');
 const floorTop=h*.65,vx=w*.62;
 c.save();c.beginPath();c.moveTo(0,h*.78);c.lineTo(w*.68,floorTop);c.lineTo(w,h*.78);c.lineTo(w,h);c.lineTo(0,h);c.closePath();c.clip();
 for(let i=-55;i<45;i++){
  const a=i*w*.075,b=(i+1)*w*.075,ta=vx+(a-vx)*.18,tb=vx+(b-vx)*.18;
  poly(c,[[ta,floorTop],[tb,floorTop],[b,h],[a,h]],['#756b60','#827263','#6f665e','#8a7766'][(i+60)%4]);
  line(c,ta,floorTop,a,h,'#3e4246',.8);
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
  }
  rect(c,shelfX,sy+h*.108,w*.18,2,'#a49079');
 }
 const wx=w*.69,wy=h*.17,ww=w*.24,wh=h*.35;
 rect(c,wx-3,wy-3,ww+6,wh+6,'#152b3d');c.save();c.beginPath();c.rect(wx,wy,ww,wh);c.clip();sky(c,w,h*.58,false);c.restore();
 rect(c,wx+ww*.5,wy,2,wh,'#8c9393');rect(c,wx,wy+wh*.5,ww,2,'#8c9393');rect(c,wx-3,wy+wh,ww+7,3,'#a4a398');
 for(const cx of [wx-7,wx+ww+3]){rect(c,cx,wy-4,6,wh+12,'#6b6a75');rect(c,cx+2,wy-4,1,wh+12,'#939091');}
 const deskY=h*.69;poly(c,[[w*.13,deskY-8],[w*.39,deskY-15],[w*.47,deskY],[w*.19,deskY+8]],'#ac8f75');rect(c,w*.19,deskY+8,3,h*.16,'#403d42');rect(c,w*.43,deskY+1,3,h*.14,'#403d42');
 for(let i=0;i<4;i++)rect(c,w*.2+i*3,deskY-19,2,10,['#b6a083','#6b8390','#997984','#d3bd92'][i]);
 const lx=w*.35,ly=deskY-28;rect(c,lx,ly,2,25,'#c1a88b');poly(c,[[lx-7,ly],[lx-3,ly-9],[lx+5,ly-9],[lx+9,ly]],'#ead2a1');rect(c,lx-4,deskY-4,10,2,'#bda685');
 rect(c,w*.55,h*.73,23,4,'#9a8b7c');rect(c,w*.56,h*.73+4,2,10,'#384653');rect(c,w*.55+20,h*.73+4,2,10,'#384653');
 return {gy:h*.78,actorX:w*.59,actorY:h*.73,lights:[[lx,ly,w*.35],[wx+ww/2,wy+wh/2,w*.2]]};
}
export function drawDiorama(c,A,scene,playing,reduced,actor){
 if(!SETS.has(scene))return false;
 const {w,h,px:p}=A.layout,t=A.t,home=scene==='house'||scene==='dawn',morning=scene==='dawn';
 // Static masonry is cached, avoiding thousands of primitive draws every frame.
 if(!A.diorama||A.diorama.scene!==scene||A.diorama.w!==w||A.diorama.h!==h){
  const canvas=document.createElement('canvas');canvas.width=w*2;canvas.height=h*2;const cc=canvas.getContext('2d');cc.scale(2,2);
  const set=home?homeSet(cc,w,h,morning):scene==='room'?roomSet(cc,w,h):streetSet(cc,w,h,scene);
  // Local light pools are baked into the set, with broad low-contrast bounce.
  cc.save();cc.globalCompositeOperation='screen';
  for(const [lx,ly,rr] of set.lights){glow(cc,lx,set.gy+8,rr*.9,'rgba(212,168,107,.12)');}
  cc.restore();
  A.diorama={canvas,w,h,scene,...set};
 }
 const D=A.diorama;
 // The detailed backdrop is composited directly to the display canvas.
 c.clearRect(0,0,w,h);
 if(home){
  const d=D.door,open=smooth(A.doorOpen),leaf=Math.max(2,d.w*Math.cos(open*1.48));
  rect(c,d.x,d.y,d.w,d.h,'#b6875c');rect(c,d.x+d.w*.2,d.y+3,d.w*.65,d.h*.78,'#eac68a');rect(c,d.x+d.w*.4,d.y+d.h*.17,d.w*.3,d.h*.57,'#fff0bc');
  poly(c,[[d.x,d.y+d.h*.8],[d.x+d.w,d.y+d.h*.8],[d.x+d.w,d.y+d.h],[d.x,d.y+d.h]],'#8d6850');
  rect(c,d.x,d.y,leaf,d.h,'#3c4148');
  for(let i=0;i<2;i++){rect(c,d.x+3,d.y+4+i*d.h*.47,Math.max(1,leaf-6),d.h*.39,'#596069');rect(c,d.x+4,d.y+5+i*d.h*.47,Math.max(1,leaf-8),d.h*.37,'#414956');}
  rect(c,d.x+leaf-3,d.y+d.h*.56,1,3,'#edc88a');
  c.save();c.globalAlpha=open*.3;poly(c,[[d.x+leaf,D.gy+3],[d.x+d.w,D.gy+3],[d.x+d.w+w*.1,h],[d.x-w*.12,h]],'#f4cb8d');c.restore();
  if(playing&&!reduced)A.houseApproach=Math.min(1,A.houseApproach+(A.houseHurry?.012:.003));
 }
 for(const [lx,,radius] of D.lights)for(let i=0;i<12;i++){
  const y=D.gy+3+(h-D.gy)*i/13,span=radius*(.15+hash(i)*.3),sway=Math.sin(t*.024+i)*2;
  c.save();c.globalAlpha=.22*(1-i/14);rect(c,lx-span/2+sway,y,span,1,morning?'#f7e0b0':'#dfbd86');c.restore();
 }
 const approach=home?(morning||reduced?1:smooth(A.houseApproach)):1;
 if(playing&&!reduced)A.wanderer.walk+=.095;
 const x=home?D.actorX-(1-approach)*w*.19:scene==='room'?D.actorX:w*(.47+Math.sin(t*.002)*.11);
 const pose={walk:scene==='room'||scene==='storm'||reduced||home&&approach>.99?null:A.wanderer.walk,knock:home&&approach>.98?A.wanderer.knockArm:0,look:1,mood:morning?'smile':A.mood,warm:home?.85:.5,seated:scene==='room'||scene==='storm'};
 const actorP=p*1.1;
 // Directional cast shadow and a compressed reflection anchored at the feet.
 c.save();c.globalAlpha=.32;poly(c,[[x-6,D.actorY],[x+7,D.actorY],[x-w*.1,D.actorY+h*.1],[x-w*.14,D.actorY+h*.08]],'#122635');c.restore();
 if(scene!=='room'){c.save();c.beginPath();c.rect(0,D.actorY+2,w,h-D.actorY);c.clip();c.translate(0,D.actorY*1.33);c.scale(1,-.33);c.globalAlpha=.13;actor(x,D.actorY,actorP,pose);c.restore();}
 actor(x,D.actorY,actorP,pose);
 if(scene==='room')rect(c,x+7,D.actorY-10,3,5,A.phoneGlow>.1?'#e4f4ec':'#849fa8');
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
 // Foreground railing is a deliberately soft near-camera occluder.
 c.filter=`blur(${Math.max(1,D.w*.006)}px)`;
 poly(c,[[-5,D.h*.9],[D.w*.14,D.h*.97],[D.w*.14,D.h+5],[-5,D.h+5]],'rgba(9,23,35,.7)');
 poly(c,[[D.w*.91,D.h],[D.w+5,D.h*.89],[D.w+5,D.h+5]],'rgba(9,23,35,.65)');
 c.restore();
}
