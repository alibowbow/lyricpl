// Code-authored material studies, evaluated only when a set is cached.
export const noise=n=>{const v=Math.sin(n*127.1+31.7)*43758.5453;return v-Math.floor(v);};
export function path(c,points){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
export function fill(c,points,color){path(c,points);c.fillStyle=color;c.fill();}
// Interpolate a planar quadrilateral in clockwise order: upper left, upper right,
// lower right, lower left. Shared by stone facets and projected window panes.
export function quadPoint(points,u,v){
 const [a,b,d,e]=points;
 return [(a[0]*(1-u)+b[0]*u)*(1-v)+(e[0]*(1-u)+d[0]*u)*v,
  (a[1]*(1-u)+b[1]*u)*(1-v)+(e[1]*(1-u)+d[1]*u)*v];
}
export function windowLight(c,corners,{cool=false,strength=.28}={}){
 c.save();c.globalCompositeOperation='screen';
 const rgb=cool?'139,186,224':'255,193,108';
 const near=quadPoint(corners,.5,0),far=quadPoint(corners,.5,1);
 const g=c.createLinearGradient(...near,...far);
 g.addColorStop(0,`rgba(${rgb},${strength})`);g.addColorStop(.65,`rgba(${rgb},${strength*.7})`);g.addColorStop(1,`rgba(${rgb},0)`);
 c.fillStyle=g;
 // Leave the mullions dark. The beams end on the receiving surface, not in midair.
 for(let row=0;row<2;row++)for(let col=0;col<2;col++){
  const u=col*.5,v=row*.5,p=.025;
  path(c,[quadPoint(corners,u+p,v+p),quadPoint(corners,u+.5-p,v+p),
   quadPoint(corners,u+.5-p,v+.5-p),quadPoint(corners,u+p,v+.5-p)]);c.fill();
 }
 c.restore();
}
const color=(rgb,light)=>`rgb(${rgb.map(v=>Math.round(Math.min(255,Math.max(0,v*light)))).join(',')})`;
export function masonry(c,x,y,w,h,{seed=0,morning=false,warm=false,course=5}={}){
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
 c.fillStyle=morning?'#565656':'#283840';c.fillRect(x,y,w,h);
 const base=warm?(morning?[151,134,108]:[103,103,91]):(morning?[131,137,131]:[77,94,103]);
 let row=0;
 for(let yy=y;yy<y+h;){
  const rh=course*(.8+noise(seed+row*51)*.4);let col=0;
  for(let xx=x-course*(row%2?1.2:2.5);xx<x+w;){
   const n=noise(seed+row*89+col*23),bw=course*(1.3+n*1.7),gap=.45;
   const a=xx+gap,b=xx+bw-gap,t=yy+gap,d=yy+rh-gap,chip=.35+n*.7;
   const points=[[a+chip,t],[b-chip*.4,t],[b,t+chip],[b-.2,d-.2],[a+.5,d],[a,t+chip]];
   const variation=.89+n*.2+Math.sin(xx*.05+yy*.09)*.06;
   fill(c,points,color(base,variation));
   // Bevel normals: upper-left facets catch sky light; lower facets stay occluded.
   fill(c,[[a+chip,t],[b-chip*.4,t],[b-.8,t+.8],[a+.6,t+.8]],color(base,variation+ .2));
   fill(c,[[a,t+chip],[a+.65,t+1],[a+.7,d-.4],[a+.2,d]],color(base,variation+.09));
   fill(c,[[a+.5,d-.65],[b-.2,d-.8],[b-.2,d-.2],[a+.5,d]],color(base,variation-.22));
   // Small clustered inclusions and an occasional crack; never full-frame grain.
   for(let k=0;k<3;k++){
    const q=noise(seed+row*13+col*197+k),px=a+1+q*Math.max(0,bw-3),py=t+1+noise(k+col*31)*Math.max(0,rh-2.5);
    c.fillStyle=color(base,variation+(k%2?.08:-.13));c.fillRect(px,py,.5+q*1.8,.45);
   }
   if(n>.88){c.strokeStyle=color(base,variation-.27);c.lineWidth=.45;c.beginPath();c.moveTo(a+bw*.6,t);c.lineTo(a+bw*.51,t+rh*.3);c.lineTo(a+bw*.58,t+rh*.6);c.stroke();}
   xx+=bw;col++;
  }
  yy+=rh;row++;
 }
 c.restore();
}
export function timber(c,x,y,w,h,vertical=false,seed=0){
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
 const g=c.createLinearGradient(x,y,vertical?x+w:x,vertical?y:y+h);
 g.addColorStop(0,'#8d7963');g.addColorStop(.2,'#65594c');g.addColorStop(1,'#36393b');
 c.fillStyle=g;c.fillRect(x,y,w,h);
 const across=vertical?w:h,along=vertical?h:w;
 for(let i=1;i<across;i+=1.4){
  const t=noise(seed+i*37);c.strokeStyle=t>.5?'rgba(192,163,120,.3)':'rgba(19,27,31,.36)';c.lineWidth=.45;c.beginPath();
  for(let j=0;j<=6;j++){const d=along*j/6,off=i+Math.sin(j*.8+t*9)*.45;const xx=x+(vertical?off:d),yy=y+(vertical?d:off);j?c.lineTo(xx,yy):c.moveTo(xx,yy);}c.stroke();
 }
 c.restore();
}
export function plaster(c,x,y,w,h,morning=false){
 const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,morning?'#b9ab91':'#8c8c7c');g.addColorStop(1,morning?'#827d73':'#575f60');
 c.fillStyle=g;c.fillRect(x,y,w,h);
 for(let i=0;i<w*h/23;i++){
  const xx=x+noise(i*19)*w,yy=y+noise(i*31+7)*h;
  c.fillStyle=i%2?'rgba(218,207,175,.13)':'rgba(43,49,48,.1)';c.fillRect(xx,yy,1+noise(i)*2,.5);
 }
}
// Project a silhouette away from a lamp; useful for eaves, rails and furniture.
export function castShadow(c,edge,light,length=2,alpha=.22){
 const projected=edge.map(([x,y])=>[x+(x-light[0])*length,y+(y-light[1])*length]);
 c.save();c.globalAlpha*=alpha;fill(c,[...edge,...projected.reverse()],'#111c2a');c.restore();
}
export function wetPath(c,pools){
 c.beginPath();
 for(const {x,y,rx,ry} of pools){
  c.moveTo(x-rx,y);
  c.bezierCurveTo(x-rx*.65,y-ry,x+rx*.35,y-ry*.8,x+rx,y-ry*.2);
  c.bezierCurveTo(x+rx*.83,y+ry*.6,x-rx*.3,y+ry,x-rx,y);c.closePath();
 }
}
export function puddles(c,pools,lights,morning=false){
 c.save();c.globalAlpha*=.46;wetPath(c,pools);c.clip();
 for(const {x,y,rx,ry} of pools){
  const g=c.createLinearGradient(x,y-ry,x,y+ry);g.addColorStop(0,morning?'#949b97':'#536d7c');g.addColorStop(.6,morning?'#6f818c':'#394f64');g.addColorStop(1,morning?'#b0b9ad':'#8babb1');
  c.fillStyle=g;c.fillRect(x-rx,y-ry,rx*2,ry*2);
  for(const [lx,,radius] of lights){
   const strength=Math.max(0,1-Math.abs(lx-x)/(rx+radius*.4));if(!strength)continue;
   for(let k=0;k<8;k++){
    const span=radius*(.08+noise(k)*.18),xx=lx+Math.sin(k*4)*2;
    c.fillStyle=`rgba(237,192,121,${strength*.32*(1-k/10)})`;c.fillRect(xx-span/2,y-ry+ry*2*k/8,span,.6);
   }
  }
 }
 c.restore();
}
