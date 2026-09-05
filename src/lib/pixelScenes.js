// Native Canvas scenery on a shared pixel grid. All architecture is drawn here.
const C={ink:'#101b32',deep:'#172641',far:'#253654',mid:'#344969',edge:'#62799b',sky:'#122947',blue:'#24466a',light:'#f4d99a',amber:'#dba86c',wet:'#29435b'};
const hash=n=>{const v=Math.sin(n*127.1+71.7)*43758.5453;return v-Math.floor(v);};
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>x*x*(3-2*x);
function r(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function line(c,x,y,xx,yy,color){c.strokeStyle=color;c.lineWidth=1;c.beginPath();c.moveTo(Math.round(x)+.5,Math.round(y)+.5);c.lineTo(Math.round(xx)+.5,Math.round(yy)+.5);c.stroke();}

function sky(c,w,h,t,morning=false){
  const colors=morning?['#555e86','#697493','#89939f','#afb0ab','#d8c6ad']:['#102540','#17304f','#203c5d','#304c6c','#52637d'];
  colors.forEach((col,i)=>r(c,0,i*h/5,w,Math.ceil(h/5)+1,col));
  // Ordered, sparse boundary dithering. No animated noise over the artwork.
  for(let band=1;band<5;band++)for(let x=0;x<w;x+=4){r(c,x+(band%2)*2,band*h/5-1,1,1,colors[band]);}
  for(let i=0;i<34&&!morning;i++){const x=hash(i)*w,y=hash(i+41)*h*.62;r(c,x,y,1,1,i%7===0?'#ced6cb':'#7d97ae');}
  const mx=w*.79,my=h*.23;
  if(!morning){r(c,mx+2,my,7,1,'#d8dfd2');r(c,mx,my+1,11,7,'#e7e6c8');r(c,mx+2,my+8,7,1,'#d8dfd2');r(c,mx+1,my+2,2,5,'#b8ccd0');}
  for(let i=0;i<3;i++){
    const x=((hash(i+17)*w+t*(i+1)*.008)%(w+70))-45,y=8+i*12;
    r(c,x+8,y,39,2,morning?'#9c9dae':'#27405b');r(c,x,y+2,64,3,morning?'#a5a5b1':'#263c56');
    r(c,x+15,y+5,53,2,morning?'#b4afb7':'#294460');
  }
}
function skyline(c,w,base,t,layer){
  const bw=layer===0?14:25,shift=Math.floor(t*(layer===0?.004:.011));
  for(let i=-1;i<w/bw+2;i++){
    const x=i*bw-shift%bw,bh=8+Math.floor(base*(.1+hash(i+layer*100)*.24)),y=base-bh;
    r(c,x,y,bw-2,bh,layer===0?C.far:C.mid);r(c,x,y,bw-2,1,layer===0?'#415979':'#587091');
    if(i%3===0){r(c,x+3,y-3,bw-8,3,layer===0?C.far:C.mid);line(c,x+7,y-3,x+7,y-9,'#405d7e');}
    for(let wy=y+4;wy<base-2;wy+=6)for(let wx=x+3;wx<x+bw-4;wx+=5){
      if(hash(wx+wy*31)>.6)r(c,wx,wy,2,2,hash(wx*3+wy)>.6?'#d8b47c':'#718da4');
    }
  }
}
function brick(c,x,y,w,h,morning=false){
  r(c,x,y,w,h,morning?'#746578':'#324057');
  for(let yy=0;yy<h;yy+=6){
    line(c,x,y+yy,x+w,y+yy,morning?'#9f8790':'#4c5368');
    for(let xx=(yy%12===0?0:6);xx<w;xx+=13){
      line(c,x+xx,y+yy,x+xx,y+Math.min(h,yy+5),morning?'#9f8790':'#4c5368');
      if(hash(xx+yy)>.7)r(c,x+xx+2,y+yy+2,Math.min(8,w-xx-2),1,morning?'#867382':'#394960');
    }
  }
}
function windowPane(c,x,y,w,h,t){
  r(c,x-2,y-2,w+4,h+4,C.ink);r(c,x,y,w,h,C.amber);r(c,x+2,y+2,w-4,h-4,C.light);
  r(c,x+3,y,2,h,'#c09464');r(c,x+w-5,y,2,h,'#c09464');
  for(let fold=6;fold<w*.25;fold+=4)r(c,x+fold,y,1,h,'#d4af77');
  for(let fold=w*.76;fold<w-5;fold+=4)r(c,x+fold,y,1,h,'#d4af77');
  r(c,x+w*.18,y+h*.7,w*.12,2,'#b48760');r(c,x+w*.22,y+h*.72,1,h*.25,'#a37958');
  r(c,x+2,y+h-2,w-4,2,'#ba9468');
  r(c,x+w*.5,y,2,h,C.ink);r(c,x,y+h*.47,w,2,C.ink);
  r(c,x-3,y+h+2,w+6,2,'#657186');r(c,x,y+h+4,w,1,'#26364c');
}
function wetGround(c,w,h,gy,t,lights,morning=false){
  r(c,0,gy,w,h-gy,morning?'#5d6478':'#172d45');
  for(let y=gy+4;y<h;y+=7){
    line(c,0,y,w,y,morning?'#73768a':'#233b55');
    for(let x=0;x<w;x+=33)line(c,x+(y%14)*2,y,x+(y%14)*2+6,y+6,morning?'#686b80':'#1e334c');
  }
  for(const [x,width,color] of lights){
    for(let i=0;i<11;i++){
      const y=gy+2+i*(h-gy)/12,sway=Math.round(Math.sin(t*.028+i*1.7)*2),len=(width+hash(i+31)*13)*(1-i*.06);
      c.save();c.globalAlpha=.55-i*.038;r(c,x-len/2+sway,y,len,i<4?2:1,color);c.restore();
    }
  }
  for(let i=0;i<17;i++){
    const x=hash(i+3)*w,y=gy+hash(i+70)*(h-gy),phase=((t*.014+i*.618)%1),size=1+Math.floor(phase*5);
    c.save();c.globalAlpha=(1-phase)*.4;
    r(c,x-size,y,size*2,1,morning?'#b5bac2':'#6f91ae');r(c,x-size-1,y-1,1,1,'#536c87');r(c,x+size,y-1,1,1,'#536c87');c.restore();
  }
}
function rain(c,w,h,t,amount=1,front=false){
  const count=Math.floor((front?16:46)*amount);
  for(let i=0;i<count;i++){
    const depth=front?1.5:.55+hash(i)*.4,speed=front?1.9:.75;
    const x=((hash(i+83)*w-t*.12*depth)%(w+12)+w+12)%(w+12)-6;
    const y=(hash(i+43)*h+t*speed)%(h+15)-10;
    r(c,x,y,1,front?3:2,front?'#8aacc4':'#4c7594');
    if(front)r(c,x-1,y+3,1,2,'#6a92b0');
  }
}
function lamp(c,x,gy,height,t){
  r(c,x,gy-height,2,height,C.ink);r(c,x-5,gy-height,12,2,C.ink);
  r(c,x-4,gy-height+2,10,4,'#dba565');r(c,x-2,gy-height+2,6,3,'#ffe5aa');
  c.save();c.globalAlpha=.08;
  for(let y=gy-height+6;y<gy;y+=3){const spread=(y-gy+height)*.26;r(c,x-spread,y,spread*2+2,3,'#f1cc83');}c.restore();
}

export function drawPixelScene(c,A,scene,playing,reduced,actor){
  if(!['street','alley','citywalk','neon','house','dawn','room','storm'].includes(scene))return false;
  const {w,h,px:p}=A.layout,t=A.t,gy=Math.round(h*.77);
  const home=scene==='house'||scene==='dawn',morning=scene==='dawn';
  const lights=[];
  if(home){
    sky(c,w,gy,t,morning);
    const hx=Math.round(w*.12),hw=Math.round(w*.76),hy=Math.round(h*.26),hh=gy-hy;
    // Continuous house silhouette, eaves, pixel tile rows and brick courses.
    brick(c,hx,hy,hw,hh,morning);
    r(c,hx+hw*.12,hy-25,9,17,morning?'#716c80':'#33425a');
    r(c,hx+hw*.12-1,hy-26,11,2,morning?'#a39296':'#647087');
    for(let i=0;i<8;i++)r(c,hx+12-i*3,hy-16+i*2,hw-24+i*6,2,morning?'#49566e':'#23314c');
    for(let y=hy-14;y<hy;y+=4)for(let x=hx-3;x<hx+hw+4;x+=8)r(c,x+(y%8),y,5,1,morning?'#7b8296':'#4b6382');
    r(c,hx-9,hy,hw+18,3,C.ink);r(c,hx-7,hy+3,hw+14,2,morning?'#9290a0':'#53627a');
    const wx=hx+hw*.14,wy=hy+hh*.27,ww=hw*.25,wh=hh*.35;
    windowPane(c,wx,wy,ww,wh,t);
    const dx=Math.round(hx+hw*.62),dy=Math.round(hy+hh*.2),dw=Math.round(hw*.2),dh=gy-dy;
    r(c,dx-3,dy-3,dw+6,dh+3,C.ink);r(c,dx-2,dy-2,dw+4,2,morning?'#b3a198':'#737489');
    // Hallway floor, back wall and distant lit doorway, all native pixel geometry.
    r(c,dx,dy,dw,dh,'#c18e62');r(c,dx+dw*.23,dy+5,dw*.58,dh*.71,'#ebc58a');
    r(c,dx+dw*.4,dy+dh*.15,dw*.25,dh*.48,'#86604a');r(c,dx+dw*.43,dy+dh*.17,dw*.2,dh*.46,'#fae0a1');
    for(let y=dy+dh*.76;y<gy;y+=4)r(c,dx,y,dw,1,'#946d52');
    const open=smooth(clamp(A.doorOpen)),leaf=Math.max(2,Math.round(dw*Math.cos(open*1.48)));
    r(c,dx,dy,leaf,dh,morning?'#56505c':'#293045');
    for(let x=dx+3;x<dx+leaf;x+=5)r(c,x,dy+3,1,dh-6,morning?'#786674':'#454357');
    r(c,dx+leaf-3,dy+dh*.56,1,2,C.amber);
    r(c,dx-4,gy,dw+8,3,morning?'#9c9399':'#67718a');
    r(c,dx+dw+7,dy+dh*.62,12,9,C.ink);r(c,dx+dw+8,dy+dh*.62+1,10,7,morning?'#7d7b88':'#46516c');
    r(c,dx+dw+9,dy+dh*.62+3,8,1,'#a79f9a');
    lamp(c,dx+dw+9,gy,Math.round(hh*.72),t);
    lights.push([wx+ww/2,ww,C.amber],[dx+dw/2,dw,C.light]);
    wetGround(c,w,h,gy+3,t,lights,morning);
    r(c,dx+2,gy+5,dw-4,4,morning?'#938372':'#554d4c');
    for(let i=dx+4;i<dx+dw-3;i+=3)r(c,i,gy+6,1,2,morning?'#bca88a':'#796b5b');
    if(open>.02){
      c.save();c.globalAlpha=open*.17;
      for(let y=gy+3;y<h;y++){const d=(y-gy)*.6;r(c,dx+leaf-d,y,dw-leaf+d*2,1,'#f7d597');}c.restore();
    }
    if(playing&&A.houseApproach<1)A.houseApproach=clamp(A.houseApproach+(A.houseHurry?.012:.003));
    const approach=morning||reduced?1:smooth(A.houseApproach),scale=Math.max(1,Math.round(p/3));
    const rest=dx-14*scale,start=Math.max(12,rest-w*.18),x=start+(rest-start)*approach;
    if(playing&&approach<.99)A.wanderer.walk+=.11;
    actor(x,gy+3,p,{walk:approach<.99&&!reduced?A.wanderer.walk:null,knock:approach>.98&&!reduced?A.wanderer.knockArm:0,look:1,mood:morning?'smile':A.mood,warm:.35+open*.6});
    if(!morning){rain(c,w,h,t,.65,true);}return true;
  }
  if(scene==='room'){
    r(c,0,0,w,h,'#2c3048');
    for(let x=0;x<w;x+=15)r(c,x,0,1,h,'#353950');
    const wx=Math.round(w*.53),wy=Math.round(h*.13),ww=Math.round(w*.34),wh=Math.round(h*.49);
    r(c,wx-3,wy-3,ww+6,wh+6,C.ink);c.save();c.beginPath();c.rect(wx,wy,ww,wh);c.clip();
    sky(c,w,h*.55,t);skyline(c,w,wy+wh,t,0);rain(c,w,h,t,.6);c.restore();
    r(c,wx+ww*.5,wy,2,wh,C.ink);r(c,wx-4,wy+wh,ww+8,3,'#69748a');
    r(c,wx-7,wy-5,5,wh+9,'#655574');r(c,wx+ww+2,wy-5,5,wh+9,'#655574');
    wetGround(c,w,h,gy,t,[],false);
    r(c,w*.08,gy-23,w*.35,22,'#45425a');r(c,w*.08-2,gy-25,w*.35+4,4,'#8d7b87');
    for(let i=0;i<3;i++){r(c,w*.09+i*4,gy-35,3,10,['#876779','#5b7990','#be9b7f'][i]);}
    r(c,w*.2,gy-51,2,26,'#9d8d8b');r(c,w*.2-8,gy-51,18,3,'#e1bb89');r(c,w*.2-5,gy-56,12,5,'#ebcc9d');
    c.save();c.globalAlpha=.08;for(let y=gy-47;y<gy;y+=2)r(c,w*.2-(y-gy+51)*.5,y,(y-gy+51)+2,2,'#ffd9a1');c.restore();
    r(c,w*.57,gy-12,30,5,'#6d7183');r(c,w*.58,gy-7,2,8,C.ink);r(c,w*.66,gy-7,2,8,C.ink);
    actor(w*.62,gy-12,p,{seated:true,warm:.5,mood:A.mood});
    r(c,w*.62+8,gy-23,3,5,A.phoneGlow>.1?'#c2e0e4':'#809ba9');return true;
  }
  sky(c,w,gy,t);skyline(c,w,gy-19,t,0);skyline(c,w,gy-6,t,1);
  if(scene==='alley'){
    brick(c,0,h*.16,w*.21,gy-h*.16);brick(c,w*.81,h*.1,w*.19,gy-h*.1);
    r(c,w*.18,h*.18,2,gy-h*.18,'#6f7285');r(c,w*.84,h*.12,2,gy-h*.12,'#656d83');
    windowPane(c,w*.03,h*.33,w*.12,h*.16,t);windowPane(c,w*.86,h*.25,w*.1,h*.17,t);
    line(c,0,h*.12,w,h*.08,C.ink);line(c,0,h*.13,w,h*.1,'#647895');
    lights.push([w*.09,15,C.amber],[w*.89,13,C.light]);
  }else{
    // A bespoke storefront row gives the foreground scale and visual rhythm.
    const by=gy-35;
    for(let i=0;i<4;i++){
      const x=i*w/4,ww=w/4-2;
      r(c,x,by-3,ww,38,i%2?'#344054':'#34364e');r(c,x,by-4,ww,2,'#71809a');
      r(c,x+4,by+9,ww-8,21,'#1b293f');
      for(let j=0;j<3;j++){r(c,x+6+j*(ww-12)/3,by+11,(ww-15)/3,16,i===1?'#a68368':'#4d677d');}
      const neon=scene==='neon',color=neon?['#cf7499','#77b6cc','#ddbc83','#9b92c4'][i]:i%2?'#c7aa7b':'#829eaf';
      r(c,x+5,by,ww-10,4,color);r(c,x+8,by+1,ww-16,1,neon?'#e6dfcf':'#b3c3bd');
      lights.push([x+ww/2,ww*.45,color]);
    }
  }
  r(c,0,gy-2,w,3,'#6a7485');wetGround(c,w,h,gy+1,t,lights);
  if(scene!=='storm')lamp(c,w*.73,gy,Math.round(h*.4),t);
  rain(c,w,h,t,scene==='storm'?1:.7);
  if(playing){A.wanderer.x+=.23;A.wanderer.walk+=.105;if(A.wanderer.x>w+15)A.wanderer.x=-15;}
  const x=scene==='storm'?w*.47:A.wanderer.x;
  // Pixel reflection shares the actor's current pose and a flat water surface.
  const pose={walk:scene==='storm'||reduced?null:A.wanderer.walk,look:1,mood:A.mood,warm:.25};
  c.save();c.beginPath();c.rect(0,gy+3,w,h-gy);c.clip();c.translate(x,gy+3);c.scale(1,-.28);c.translate(-x,-gy-1);c.globalAlpha=.14;actor(x,gy+1,p,pose);c.restore();
  actor(x,gy+1,p,{...pose,seated:scene==='storm'});
  if(scene==='storm'&&Math.floor(t/140)%5===2&&!reduced){
    c.save();c.globalAlpha=.08;r(c,0,0,w,h,'#d9dce4');c.restore();
    line(c,w*.66,0,w*.61,h*.18,'#b8cde0');line(c,w*.61,h*.18,w*.64,h*.18,'#b8cde0');line(c,w*.64,h*.18,w*.59,h*.3,'#b8cde0');
  }
  // Small on-contact splashes rather than constant water under the character.
  if(playing&&!reduced&&Math.abs(Math.sin(A.wanderer.walk))<.2&&scene!=='storm'){
    r(c,x-6,gy,2,1,'#9fb5c5');r(c,x+5,gy-1,1,2,'#9fb5c5');
  }
  rain(c,w,h,t,scene==='storm'?1:.65,true);return true;
}
