// Shared hand-drawn character: the original three-head silhouette and costume.
// Coordinates are in head units; all poses therefore share exactly one face.
const TAU = Math.PI * 2;
const ellipse = (c, x, y, rx, ry, color, rotation = 0) => {
  c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, rotation, 0, TAU); c.fill();
};
function shape(c, d, fill, stroke = '#1b2030', width = 0.018) {
  const p = new Path2D(d); c.fillStyle = fill; c.fill(p);
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(p); }
}

export function drawCelHead(c, cx, cy, unit, { time = 0, look = 0, mood = 'wist', warm = 0 } = {}) {
  c.save(); c.translate(cx, cy); c.scale(unit, unit);
  c.lineJoin = 'round'; c.lineCap = 'round';
  const turn = look * 0.065;
  ellipse(c, -0.445, 0.085, 0.075, 0.12, '#dca582');
  ellipse(c, 0.445, 0.085, 0.075, 0.12, '#e9b99a');
  shape(c, 'M -.44 -.12 Q -.46 -.54 0 -.54 Q .46 -.53 .45 -.1 L .41 .21 Q .29 .46 .04 .49 Q -.22 .48 -.38 .25 Z', '#f2c9a5');
  shape(c, 'M -.44 -.1 Q -.4 .24 -.18 .36 Q .03 .47 .23 .37 Q .13 .51 -.04 .48 Q -.37 .43 -.44 .15 Z', '#dba582', null);
  shape(c, 'M -.34 -.2 Q .05 -.43 .34 -.14 Q .23 .06 .29 .23 Q -.01 .31 -.26 .2 Z', '#f9d9b8', null);
  [-1, 1].forEach(side => {
    const x = turn + side * 0.178, y = 0.12;
    const phase = time % 263;
    const closed = phase > 249 && phase < 258;
    const sad = mood === 'sad' || mood === 'wist';
    ellipse(c, x + side * 0.065, 0.255, 0.081, 0.029, 'rgba(208,115,109,.22)');
    if (closed || mood === 'smile') {
      c.strokeStyle = '#292333'; c.lineWidth = 0.027; c.beginPath();
      c.moveTo(x - .078, y); c.quadraticCurveTo(x, y + (closed ? .018 : -.052), x + .078, y); c.stroke();
    } else {
      ellipse(c, x, y, .09, sad ? .097 : .112, '#ffead5');
      ellipse(c, x + look * .012, y + .004, .061, sad ? .091 : .103, '#33384c');
      ellipse(c, x + look * .012, y + .047, .049, .045, '#66677b');
      ellipse(c, x + look * .012, y - .006, .034, .069, '#222739');
      ellipse(c, x - .024, y - .038, .024, .024, '#fff7e6');
      ellipse(c, x + .03, y + .048, .011, .012, '#d6e6ef');
      c.strokeStyle = '#292333'; c.lineWidth = .026; c.beginPath();
      c.moveTo(x - .089, y - .04); c.quadraticCurveTo(x, y - .092, x + .086, y - .04); c.stroke();
    }
    c.strokeStyle = '#34303b'; c.lineWidth = .027; c.beginPath();
    c.moveTo(x - .075, -.065 + (sad && side < 0 ? .02 : 0));
    c.quadraticCurveTo(x, -.093, x + .073, -.065 + (sad && side > 0 ? .02 : 0)); c.stroke();
  });
  c.strokeStyle = '#c18a74'; c.lineWidth = .015; c.beginPath();
  c.moveTo(turn + .018, .19); c.lineTo(turn + .04, .25); c.lineTo(turn + .011, .26); c.stroke();
  c.strokeStyle = '#aa6e64'; c.lineWidth = .018; c.beginPath();
  c.moveTo(turn - .05, .35); c.quadraticCurveTo(turn, mood === 'smile' ? .4 : mood === 'sad' ? .325 : .36, turn + .055, .35); c.stroke();
  // Broad locks, thin internal strands and a single coherent highlight band.
  shape(c, 'M -.46 .13 Q -.59 -.22 -.39 -.47 Q -.17 -.68 .14 -.59 Q .42 -.62 .5 -.29 L .48 .14 L .39 .2 L .37 -.12 Q .26 -.03 .12 -.04 L .2 -.2 Q -.02 -.02 -.19 .02 L -.14 -.13 L -.35 .08 L -.39 -.05 Z', '#202532');
  shape(c, 'M -.43 -.3 Q -.21 -.58 .12 -.5 Q .32 -.49 .42 -.32 Q .13 -.46 -.05 -.3 L -.15 -.22 L -.12 -.35 Q -.31 -.23 -.41 -.09 Z', '#394053', null);
  shape(c, 'M -.33 -.37 Q -.05 -.54 .25 -.43 L .3 -.39 Q .02 -.44 -.23 -.28 Z', '#566075', null);
  c.strokeStyle = '#777e92'; c.lineWidth = .012; c.beginPath();
  c.moveTo(-.3, -.4); c.quadraticCurveTo(-.06, -.51, .18, -.44); c.stroke();
  c.strokeStyle = '#131b2c'; c.lineWidth = .014;
  [[-.23,-.43,-.32,-.06],[-.04,-.46,-.12,-.13],[.2,-.45,.29,-.1]].forEach(([x,y,ex,ey]) => {
    c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+.08,y+.16,ex,ey); c.stroke();
  });
  if (warm > 0) {
    c.strokeStyle = `rgba(255,213,151,${Math.min(.85,warm)})`; c.lineWidth = .027;
    c.beginPath(); c.moveTo(.18,-.57); c.quadraticCurveTo(.49,-.51,.49,-.12); c.stroke();
    ellipse(c, .33, .15, .065, .13, `rgba(255,210,141,${warm*.26})`);
  }
  c.restore();
}

export function drawCelCharacter(c, cx, footY, p, options = {}) {
  const { time = 0, walk = null, knock = 0, look = walk == null ? 0 : 1,
    mood = 'wist', warm = .2, seated = false, dangle = false, noLegs = false } = options;
  const u = p * 11 / 3;
  const stride = walk == null ? 0 : Math.sin(walk);
  const bob = walk == null ? Math.sin(time*.028)*.012 : Math.abs(Math.sin(walk))*.035;
  c.save(); c.translate(cx, footY); c.scale(u, u); c.lineCap = 'round'; c.lineJoin = 'round';
  if (!seated) ellipse(c, 0, .025, .64, .09, 'rgba(10,17,31,.32)');
  // Curved knees, planted stance foot and a lifting trailing heel.
  if (!noLegs) [-1,1].forEach(side => {
    const sx = side*.13, fx = sx + side*stride*.21;
    const fy = seated ? (dangle ? 1.3 : .6) : -.11-Math.max(0,side*Math.cos(walk ?? Math.PI/2))*.11;
    c.strokeStyle = '#202738'; c.lineWidth = .245; c.beginPath();
    c.moveTo(sx, seated ? -.08 : -1.13);
    c.quadraticCurveTo(sx + side*stride*.1, seated ? .24 : -.54, fx, fy); c.stroke();
    c.strokeStyle = '#424b60'; c.lineWidth = .032; c.beginPath();
    c.moveTo(sx-.075, seated ? .03 : -.88); c.lineTo(fx-.06,fy-.12); c.stroke();
    ellipse(c,fx+.035,fy+.052,.17,.079,'#151c2b');
    c.strokeStyle = '#7c8594'; c.lineWidth = .018; c.beginPath(); c.moveTo(fx-.11,fy+.086); c.lineTo(fx+.16,fy+.086); c.stroke();
  });
  const torsoY = seated ? -2.01 : -3-bob;
  c.save(); c.translate(0,torsoY);
  const lean = walk == null ? 0 : .025;
  c.transform(1,0,lean,1,-lean*3,0);
  shape(c,'M -.41 1.08 Q -.54 1.28 -.49 1.68 L -.56 2.16 Q 0 2.32 .56 2.16 L .49 1.61 Q .55 1.27 .4 1.08 Z','#3c4557');
  shape(c,'M -.41 1.13 L -.26 1.26 L -.32 1.79 L -.4 2.14 L -.55 2.16 L -.49 1.54 Z','#252e40',null);
  shape(c,'M .25 1.18 L .46 1.23 L .48 1.75 L .54 2.16 L .28 2.19 Z','#293346',null);
  shape(c,'M -.12 1.15 L .15 1.15 L .2 2.19 L -.14 2.19 Z','#1c273a');
  shape(c,'M -.13 1.13 L -.34 1.24 L -.19 1.6 L -.08 1.4 Z','#596174');
  shape(c,'M .13 1.13 L .33 1.24 L .18 1.6 L .08 1.4 Z','#4b5569');
  c.strokeStyle = '#758096'; c.lineWidth = .016; c.beginPath();
  c.moveTo(-.33,1.29); c.lineTo(-.2,1.56); c.moveTo(.31,1.29); c.lineTo(.2,1.55); c.stroke();
  [.0,.24,.48].forEach(d=>ellipse(c,.215,1.63+d,.024,.025,'#a3a0a0'));
  c.strokeStyle = '#1e293b'; c.lineWidth = .023; c.beginPath();
  c.moveTo(-.43,1.79); c.lineTo(-.27,1.84); c.moveTo(.29,1.84); c.lineTo(.43,1.79); c.stroke();
  // Arm arcs follow the stride; knocking uses a raised elbow and small wrist tap.
  [-1,1].forEach(side=>{
    const raised = side===1 && knock>.03;
    const handX = raised ? .61+knock*.49 : side*(seated?.13:.34) - stride*.05;
    const handY = raised ? 1.18-knock*.26 : seated?1.95:1.92;
    c.strokeStyle = side<0?'#303a4e':'#465166'; c.lineWidth = .225; c.beginPath();
    c.moveTo(side*.41,1.25); c.quadraticCurveTo(side*.56,raised?1.27:1.68,handX,handY); c.stroke();
    if(raised || seated) ellipse(c,handX,handY,.078,.086,'#efc29e');
    if(raised){c.strokeStyle='#bb8972';c.lineWidth=.012;c.beginPath();c.moveTo(handX+.025,handY-.05);c.lineTo(handX+.05,handY+.02);c.stroke();}
  });
  const flutter = Math.sin(time*.042-.9)*.07 + stride*.055;
  shape(c,`M .1 1.09 Q .32 1.32 ${.24+flutter} 1.66 L ${.07+flutter} 1.71 Q .15 1.38 -.01 1.21 Z`,'#c8c4bd');
  shape(c,'M -.34 .98 Q 0 1.08 .34 .98 L .31 1.2 Q .05 1.34 -.3 1.22 Z','#eae1ce');
  c.strokeStyle='#b3b2ad';c.lineWidth=.023;c.beginPath();c.moveTo(-.25,1.15);c.quadraticCurveTo(0,1.22,.26,1.12);c.stroke();
  drawCelHead(c,0,.54,u/u,{time,look,mood,warm});
  c.strokeStyle=`rgba(255,218,164,${warm*.65})`;c.lineWidth=.025;c.beginPath();
  c.moveTo(.46,1.34);c.quadraticCurveTo(.47,1.8,.54,2.12);c.stroke();
  c.restore(); c.restore();
}
