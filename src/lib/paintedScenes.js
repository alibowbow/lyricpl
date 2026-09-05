// Original background plates, composited with live ground, rain, actor and door layers.
// Assets stay local to the Pages deployment. A failed request keeps the old scene.
export const PAINTED_SCENES = new Set(['street', 'alley', 'house', 'dawn']);
const BASE = import.meta.env.BASE_URL;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = x => x * x * (3 - 2 * x);
const fract = x => x - Math.floor(x);

export function createPaintedScenes() {
  let disposed = false;
  const images = {};
  // Three 1.5K plates and a small interior; no frame-sized allocations in draw.
  for (const name of ['alley', 'house', 'dawn', 'interior']) {
    const img = new Image(); img.decoding = 'async';
    img.onload = () => { if (!disposed) { images[name] = img; } };
    img.src = `${BASE}art/${name}.webp`;
    images[`${name}Request`] = img;
  }
  const splashes = [];
  let lastStep = -1;
  let lastScene = '';
  let sceneTime = 0;
  let previousTime = null;

  function light(c, x, y, r, color, alpha) {
    const g = c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,`rgba(${color},${alpha})`);g.addColorStop(1,`rgba(${color},0)`);
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }

  // Cover the viewport while keeping the door and actor in a common world space.
  function framing(w,h,house,time,reduced) {
    const zoom = reduced ? 1 : 1.018 + .009*Math.sin(time*.003);
    const scale = Math.max(w/1536,h/1024)*zoom;
    const dx = (w-1536*scale)*.5;
    const dy = (h-1024*scale)*.43;
    return {scale,dx,dy,x:v=>dx+v*scale,y:v=>dy+v*scale};
  }

  function weather(c,w,h,time,amount,reduced,foreground=false) {
    if(amount<=0)return;
    c.save(); c.lineCap='round';
    // Distant streaks live behind the actor; near drops occlude him independently.
    const count = reduced ? 13 : foreground ? 19 : 58;
    for(let i=0;i<count;i++) {
      const seed = i + (foreground?81:0);
      const depth = foreground?1.4:.5+fract(seed*.618)*.45;
      const x = fract(seed*.618033 + time*.00024*depth)* (w+30)-15;
      const y = fract(seed*.41421 + time*.004*depth)*(h+45)-25;
      c.strokeStyle=`rgba(202,224,246,${amount*(foreground?.23:.16)})`;
      c.lineWidth=foreground?1.15:.55;
      c.beginPath();c.moveTo(x,y);c.lineTo(x-3*depth,y+14*depth);c.stroke();
    }
    c.restore();
  }

  function ground(c,w,h,groundY,time,rain) {
    // Sparse rings at stable seeded positions, each with its own age and scale.
    c.save();c.lineWidth=.65;
    for(let i=0;i<16;i++) {
      const age=fract(time*.009+i*.618), x=fract(i*.381+ .13)*w;
      const y=groundY+(h-groundY)*fract(i*.718+.2);
      const depth=(y-groundY)/Math.max(1,h-groundY);
      c.strokeStyle=`rgba(214,226,246,${(1-age)*.22*rain})`;
      c.beginPath();c.ellipse(x,y,(3+age*14)*(.4+depth),(.6+age*2)*(.4+depth),0,0,Math.PI*2);c.stroke();
    }
    c.restore();
  }

  function door(c,img,F,open,time) {
    // Measured pixel rectangle of the closed door leaf in all registered plates.
    const sx=773,sy=272,sw=225,sh=477;
    const x=F.x(sx),y=F.y(sy),w=sw*F.scale,h=sh*F.scale;
    const o=smooth(clamp(open));
    if(o<.002)return {x,y,w,h};
    c.save();
    const interior=c.createLinearGradient(x,y,x+w,y+h);
    interior.addColorStop(0,'#e6b679');interior.addColorStop(.55,'#ffdf9d');interior.addColorStop(1,'#e2a467');
    c.fillStyle=interior;c.fillRect(x,y,w,h);
    // A separately painted hallway provides depth behind the opening leaf.
    if(images.interior) c.drawImage(images.interior,x,y,w,h);
    c.fillStyle='rgba(255,215,139,.13)';c.fillRect(x,y,w,h);
    const leaf=w*Math.cos(o*Math.PI*.465);
    // Hinge remains fixed on the left. Same leaf texture, no painted double door.
    c.drawImage(img,sx,sy,sw,sh,x,y,leaf,h);
    c.fillStyle=`rgba(15,15,27,${o*.4})`;c.fillRect(x,y,leaf,h);
    c.strokeStyle='#bd8b59';c.lineWidth=Math.max(.7,F.scale*2);c.strokeRect(x,y,leaf,h);
    const beam=c.createLinearGradient(x,y+h,x,y+h+h*.48);
    beam.addColorStop(0,`rgba(255,219,143,${o*.38})`);beam.addColorStop(1,'rgba(255,209,129,0)');
    c.fillStyle=beam;c.beginPath();c.moveTo(x+leaf,y+h);c.lineTo(x+w,y+h);
    c.lineTo(x+w+w*.95,y+h+h*.48);c.lineTo(x-w*1.4,y+h+h*.48);c.closePath();c.fill();
    light(c,x+w*.8,y+h*.46,w*1.4,'255,209,140',o*.12);
    // Only a few luminous particles inside the opening, with no confetti burst.
    for(let i=0;i<6;i++) {
      const mx=x+leaf+(w-leaf)*fract(i*.618+.2),my=y+h*fract(i*.414-time*.0007);
      c.fillStyle=`rgba(255,244,209,${o*.5})`;c.beginPath();c.arc(mx,my,Math.max(.5,F.scale),0,Math.PI*2);c.fill();
    }
    c.restore();return {x,y,w,h};
  }

  return {
    draw(c,A,scene,playing,reduced,actor) {
      if(!PAINTED_SCENES.has(scene))return false;
      const house=scene==='house'||scene==='dawn';
      const img=images[house?'house':'alley'];
      if(!img)return false;
      const {w,h}=A.layout;
      if(lastScene!==scene){lastScene=scene;sceneTime=0;lastStep=-1;splashes.length=0;previousTime=null;}
      const now=A.t;
      const dt=previousTime==null?0:clamp(now-previousTime,0,3);previousTime=now;
      if(playing&&!reduced)sceneTime+=dt;
      const time=sceneTime;
      const F=framing(w,h,house,time,reduced);
      c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
      c.drawImage(img,F.dx,F.dy,1536*F.scale,1024*F.scale);
      const finale=scene==='dawn';
      const morning=finale?smooth(clamp(A.dawn)):0;
      if(morning>0&&images.dawn){
        // The alternate plate is geometrically registered to the same doorway.
        c.globalAlpha=morning;c.drawImage(images.dawn,F.dx,F.dy,1536*F.scale,1024*F.scale);c.globalAlpha=1;
      }
      if(!house){c.fillStyle=scene==='street'?'rgba(22,33,73,.13)':'rgba(20,37,65,.23)';c.fillRect(0,0,w,h);}
      const rain=finale?.36*(1-morning):house?.5:.68;
      weather(c,w,h,time,rain,reduced);
      let footY=house?F.y(796):h*.83;
      const p=Math.min(h*.027,w*.022);
      let x,walk=null,knock=0,warm=.25;
      if(house){
        const d=door(c,morning>.5&&images.dawn?images.dawn:img,F,A.doorOpen,time);
        if(playing&&A.houseApproach<1) A.houseApproach=clamp(A.houseApproach+dt*(A.houseHurry?.010:.0028));
        const arrival=finale||reduced?1:smooth(A.houseApproach);
        const rest=F.x(773)-p*3.15;
        const start=Math.max(w*.11,rest-w*.22);
        x=start+(rest-start)*arrival;
        walk=arrival<.998&&playing&&!reduced?A.wanderer.walk:null;
        if(walk!=null)A.wanderer.walk+=dt*.105;
        knock=arrival>.985&&!reduced?A.wanderer.knockArm:0;
        warm=.3+A.doorOpen*.6;
        light(c,F.x(1080),F.y(330),F.scale*165,'255,199,119',.065+Math.sin(time*.014)*.006);
        if(A.heartPulse>.01)light(c,d.x+d.w*.7,d.y+d.h*.5,d.w*2,'255,190,130',A.heartPulse*.09);
      }else{
        // A restrained walk in the clear foreground; no frame-edge teleport.
        const distance=Math.min(time*.075,w*.35);
        x=w*.29+distance; walk=playing&&!reduced?time*.07:null;
        warm=.3+.22*Math.sin(x/w*Math.PI);
      }
      ground(c,w,h,Math.min(footY,h*.76),time,rain);
      const pose={walk,knock,look:house?1:.6,warm,mood:finale?'smile':A.mood};
      // Reflection is composited from the same pose, attached to the feet.
      c.save();c.beginPath();c.rect(0,footY,w,Math.max(0,h-footY));c.clip();
      c.translate(x,footY+2);c.scale(1,-.3);c.translate(-x,-footY);
      c.globalAlpha=.13*(1-morning*.45);actor(x,footY,p,{...pose,reflection:true});c.restore();
      actor(x,footY,p,pose);
      // Contact splashes are emitted only when a step reaches its planted phase.
      const step=walk==null?-1:Math.floor(walk/Math.PI);
      if(step>=0&&step!==lastStep){
        lastStep=step;if(splashes.length<8)splashes.push({x:x+(step%2?1:-1)*p*.5,y:footY,born:time});
      }
      for(let i=splashes.length-1;i>=0;i--){
        const s=splashes[i],age=(time-s.born)/24;
        if(age>1){splashes.splice(i,1);continue;}
        c.strokeStyle=`rgba(222,233,246,${(1-age)*rain*.65})`;c.lineWidth=.8;
        c.beginPath();c.ellipse(s.x,s.y,2+age*p*2,.7+age*p*.3,0,0,Math.PI*2);c.stroke();
        for(let k=-1;k<=1;k+=2){c.fillStyle=`rgba(224,236,250,${(1-age)*rain*.7})`;c.beginPath();c.arc(s.x+k*age*p*1.4,s.y-Math.sin(age*Math.PI)*p*.9,.8,0,Math.PI*2);c.fill();}
      }
      weather(c,w,h,time,rain,reduced,true);
      // Close foreground drips, separated from the plate and the distant rain.
      if(!finale&&!reduced){
        for(let i=0;i<4;i++){
          const age=fract(time*.009+i*.271),x=w*(.035+i*.306);
          c.strokeStyle=`rgba(219,233,249,${.24*rain})`;c.lineWidth=1.4;
          c.beginPath();c.moveTo(x,age*h*1.2-20);c.lineTo(x-2,age*h*1.2-9);c.stroke();
        }
      }
      c.restore();return true;
    },
    dispose(){disposed=true;for(const img of Object.values(images)){if(img instanceof Image){img.onload=null;img.onerror=null;}}splashes.length=0;},
  };
}
