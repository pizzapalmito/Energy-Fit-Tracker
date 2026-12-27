import { bench, bentRow, chest, overhead, pulldown, seated, shrug } from './foundations'
import { add, cycle, local, mirror, mix, pair, pose, rad, shoulder, type Library, type Motion, type Pose, type Tool, type Vec } from './motion'

function variant(base:Motion, adjust:(p:Pose,t:number,phase:number)=>void, gear:Partial<Motion>={}): Motion {
  return {...base,...gear,sample(t,phase) {
    const p = base.sample(t,phase)
    adjust(p,t,phase)
    return p
  }}
}

function single(base:Motion, rest:Vec):Motion {
  return variant(base,p=>{ p.hands[1] = rest },{hold:'left'})
}

// A full cycle includes a complete rep for each side. In the seesaw
// variants the opposite weight descends during the other arm's press.
function alternating(base:Motion, mode:'row'|'press'|'seesaw'='row'): Motion {
  const seesaw = mode === 'seesaw'
  return {...base,seconds:seesaw?4.8:6.2,sample(t,phase) {
    const rep = (offset:number) => {
      const amount = cycle(Math.min(1,Math.max(0,phase*2-offset)))
      return mode === 'press' ? 1-amount : amount
    }
    const left = base.sample(seesaw?t:rep(0),phase)
    const right = base.sample(seesaw?1-t:rep(1),phase)
    left.hands[1] = right.hands[1]
    left.grip[1] = right.grip[1]
    left.elbows[1] = right.elbows[1]
    return left
  }}
}

function floorPress(variant:'alternate'|'cross'|'straight'|'bar'|'bent'):Motion {
  const bar = variant === 'bar', two = variant === 'alternate'
  const base:Motion = {tool:bar?'barbell':'kettlebell',hold:two?undefined:'left',yaw:48,
    sample(t) {
      const p = pose({hip:[0,12,0],tilt:-90,ankles:mirror(14,9,83),feet:[-70,-70]})
      if (variant==='cross') {
        p.ankles[0] = [-25,10,74]
        p.knees[0] = [-1,1,0]
      } else if (variant==='bent') {
        p.ankles[0] = [-17,9,39]
        p.knees[0] = [-1,.65,0]
        p.feet[0] = -5
      } else if (bar || two) {
        p.ankles = mirror(19,9,48)
        p.feet = [0,0]
      }
      p.hands = mirror(37-19*t,38+38*t,-32-18*t)
      p.elbows = mirror(.77,-1,.42)
      if (!two) p.hands[1] = [-74,6,-23]
      return p
    }}
  return two ? alternating(base,'seesaw') : base
}

function prone(incline:number,height:number):Motion['bench'] {
  return {seat:[0,height-11,0],incline,pad:'prone'}
}

function proneRow(tool: Tool, incline:number, scapula=false):Motion {
  const h = incline ? 66 : 91
  return {tool,bench:prone(incline,h),yaw:134,sample(t){
    const p = pose({hip:[0,h,0],tilt:90-incline,ankles:mirror(18,incline?10:81,incline?-58:-83),feet:incline?[16,16]:[76,76]})
    const [,y,z] = shoulder(p,1)
    p.hands = mirror(30,y-63+t*(scapula?7:35),z-t*(scapula?1:18))
    p.elbows = mirror(.38,.7,-1)
    if (tool==='dumbbell') p.grip = [90,-90]
    if (scapula) p.shrug = t*4
    return p
  }}
}

function backwardFly(style:'bent'|'low'|'flat'|'incline'|'seated'|'machine'|'cable', grip=90): Motion {
  const machine = style==='machine', cable = style==='cable', low = style==='low'
  const sitting = style==='seated', benchAngle = style==='incline'?33:0
  const flat = style==='flat' || !!benchAngle, h = benchAngle?63:78
  const support = flat ? prone(benchAngle,h) : machine||sitting ? {seat:[0,sitting?51:43,0] as Vec,incline:0,pad:'seat' as const} : undefined
  return {tool:low||cable?'cable':machine?'machine':'dumbbell', machine:machine?'fly':undefined, bench:support,
    block:style==='bent'?{center:[0,35,60],size:[38,70,23]}:undefined,
    hold:low?'left':undefined,anchors:low?[[-86,5,38],[-86,5,38]]:cable?mirror(-110,145,86):undefined,
    yaw:flat?148:140, sample(t) {
      const p = machine?seated(90):cable?pose():sitting?seated(90,63):
        pose({hip:[0,flat?h:81,flat?0:-21],tilt:flat?90-benchAngle:80})
      if (flat) {
        p.ankles = mirror(17,benchAngle?9:70,benchAngle?-62:-83)
        p.feet = benchAngle?[12,12]:[78,78]
      }
      if (sitting) { p.tilt=63; p.ankles=mirror(12,9,31) }
      const a = rad*mix(cable||low?-22:machine?-9:9,87,t)
      p.hands=pair<Vec>(s=>add(shoulder(p,s),[s*62*Math.sin(a),machine||cable?-5:-62*Math.cos(a),machine||cable?62*Math.cos(a):0]))
      p.elbows=mirror(.6,0,-1)
      p.grip=[grip,-grip]
      if(low) p.hands[1]=[-18,53,13]
      return p
    }}
}

function upright(tool:Tool):Motion {
  return {tool,yaw:29,anchors:tool==='cable'?mirror(0,4,33):undefined,attachment:'bar',sample(t) {
    const width = tool==='dumbbell'?22:15
    return pose({hands:mirror(width+3*t,82+57*t,16+3*t),elbows:mirror(1,.83,-.36),shrug:4*t})
  }}
}

function bradford(standing:boolean): Motion {
  return {tool:'barbell',yaw:61,seconds:5.6,bench:standing?undefined:bench(86),sample(t,phase){
    const p=standing?pose():seated(86)
    const [,y,z]=shoulder(p,1)
    p.hands=mirror(38,y+5+cycle(phase*2)*(standing?38:54),z+mix(19,-16,t))
    p.elbows=mirror(1,-.7,-.16)
    return p
  }}
}

function military(tool:Tool,mode:'standard'|'arnold'|'side'|'floor'):Motion {
  const arnold = mode==='arnold'
  const base=overhead(tool,tool==='kettlebell')
  return variant(base,(p,t)=>{
    if (mode==='floor') {
      p.hip[1]=12
      p.ankles=mirror(49,9,74)
      p.feet=[-72,-72]
      p.hands.forEach(h=>{h[1]-=82})
    }
    if(arnold || tool==='kettlebell') {
      const a=arnold?175:85
      p.grip=[a*t,-a*t]
      p.hands=pair<Vec>((s,i)=>[
        mix(p.hands[i][0],s*(arnold?14:22),t),
        p.hands[i][1],p.hands[i][2]+(arnold?22:15)*t,
      ])
      p.elbows=mirror(1-.9*t,-1,-.28)
    }
    if(mode==='side') {
      p.hands[0][0]+=24*(1-t)
      p.hands[0][1]-=8*(1-t)
      p.lean=-11*(1-t)
    }
  })
}

function around():Motion {
  return {tool:'dumbbell',bench:bench(),yaw:19,seconds:5,sample(t){
    const p=seated(0), a=rad*mix(6,184,t)
    p.hands=pair<Vec>(s=>add(shoulder(p,s),[s*61*Math.sin(a),13,61*Math.cos(a)]))
    p.grip=[180*t,-180*t]
    p.elbows=mirror(.2,-1,0)
    return p
  }}
}

function pullover(tool:Tool,bent:boolean,decline=false,full=false):Motion {
  const shared=tool==='dumbbell'
  const h=decline?69:shared?46:55
  return {tool,hold:shared?'shared':undefined,vertical:shared,yaw:69,seconds:full?5:4,
    bench:shared?{seat:[0,43,-50],incline:0,crosswise:true}:bench(decline?-16:0,h),
    sample(t){
      const p=seated(decline?-16:shared?10:0,h)
      if (decline) p.ankles=mirror(15,46,65)
      const a=rad*mix(full?-76:-5,decline?96:89,t)
      const length=bent?49:61
      const [,y,z]=shoulder(p,1)
      p.hands=mirror(shared?5:decline?39:20,y+length*Math.cos(a),z-length*Math.sin(a))
      p.elbows=mirror(.6,-Math.sin(a),-Math.cos(a))
      return p
    }}
}

function protract(tool:Tool,smith=false):Motion {
  return variant(chest(tool,36,23),(p,t)=>{
    p.protraction=t*6
    p.hands=mirror(23,149+4.7*t,-42)
    p.elbows=mirror(.8,0,.3)
  },{machine:smith?'smith':undefined})
}

function press(tool:Tool,angle=0,standing=false):Motion {
  const cable = tool==='cable'
  return {tool,yaw:44,machine:cable?undefined:'press',bench:standing?undefined:bench(85),
    anchors:cable?mirror(82,standing?135:98,-57):undefined,sample(t){
      const p=standing?pose({tilt:8,hip:[0,89,0],ankles:[[15,9,22],[-15,9,-23]]}):seated(85)
      const a=rad*angle
      p.hands=pair<Vec>(s=>add(shoulder(p,s),[s*mix(17,-4,t),-7+Math.sin(a)*t*56,13+(63*Math.cos(a)-13)*t]))
      p.elbows=mirror(.92,-.52,-.8)
      return p
    }}
}

function crossover(style:'high'|'low'|'single'|'machine'):Motion {
  const machine=style==='machine', low=style==='low'
  return {tool:machine?'machine':'cable',hold:style==='single'?'left':undefined,machine:machine?'fly':undefined,
    anchors:machine?undefined:mirror(110,low?5:192,-14),bench:machine?bench(85):undefined,yaw:24,
    sample(t){
      const p=machine?seated(85):pose({hip:[0,88,0],tilt:low?0:15,ankles:[[16,9,22],[-16,9,-26]]})
      const a=rad*mix(machine?77:83,style==='single'?-35:-13,t)
      const lift=rad*(low?mix(-70,16,t):machine?-5:mix(0,-38,t))
      p.hands=pair<Vec>(s=>add(shoulder(p,s),[s*60*Math.sin(a)*Math.cos(lift),60*Math.sin(lift),60*Math.cos(a)*Math.cos(lift)]))
      p.elbows=mirror(1,-.38,-1)
      p.grip=[90,-90]
      if(style==='single') p.hands[1]=[-18,91,3]
      return p
    }}
}

function cableRow(style:'rope'|'elevated'|'seated'|'one'|'kneel'|'kneelOne'|'shotgun'|'face'):Motion {
  const kneel=style==='kneel'||style==='kneelOne'
  const single=style==='one'||style==='kneelOne'||style==='shotgun'
  const high=style==='rope'||style==='face', elevated=style==='elevated'
  const standing=style==='shotgun'||style==='face', sitting=!standing&&!kneel
  const height=elevated?63:50
  return {tool:'cable',hold:single?'left':high?undefined:'shared',attachment:high?'rope':'handles',
    anchors:mirror(0,kneel?176:style==='face'?184:standing?5:45,125),yaw:125,
    block:sitting?{center:[0,(height-12)/2,0],size:[38,height-12,54]}:undefined,sample(t) {
      const p=pose()
      if(kneel) {
        p.hip=[0,49,0]
        p.ankles=mirror(12,11,-41)
        p.feet=[65,65]
        p.tilt=-9
      } else if(sitting) {
        p.hip[1]=height
        p.ankles=mirror(16,12,elevated?64:73)
        p.feet=[-47,-47]
        p.tilt=mix(9,-4,t)
      } else if(!high) {
        p.hip=[0,86,0]
        p.ankles=[[14,9,-28],[-15,9,23]]
        p.tilt=32
        p.twist=18*t
      }
      const a=rad*(kneel?32:style==='face'?14:high?-2:standing?-54:elevated?-31:-18)
      p.hands=pair<Vec>(s=>add(shoulder(p,s),[
        s*(mix(high?9:single?18:7,high?35:single?21:7,t)-18.6),
        mix(62*Math.sin(a),style==='face'?10:high?-4:-16,t),mix(62*Math.cos(a),19,t),
      ]))
      p.elbows=high?mirror(1,0,-.77):kneel?mirror(.45,-1,-.33):mirror(.28,-.45,-1)
      p.grip=[90,-90]
      if(single) p.hands[1]=local(p,-21,-3,16)
      return p
    }}
}

function lat(style:'one'|'cross'|'v'|'reverse'|'close'):Motion {
  const cross=style==='cross', one=style==='one', handle=style==='v'
  const base=pulldown(handle?8:style==='close'?18:21)
  return variant(base,(p,t)=>{
    if(cross) p.hands=mirror(2+36*Math.sin(t*Math.PI*.78),160-60*t,17)
    else p.hands.forEach(h=>{h[1]+=4*(1-t)})
    if(one) p.hands[1]=[-15,59,32]
    const g=handle?90:style==='reverse'?180:cross?90*t:0
    p.grip=[g,-g]
    p.elbows=mirror(cross?1:.85,-.8,-.42)
  },{anchors:cross?mirror(-98,197,21):mirror(one?20:0,199,18),
    attachment:cross||one||handle?'handles':'bar',hold:one?'left':handle?'shared':undefined})
}

function down(rope:boolean):Motion {
  return {tool:'cable',attachment:rope?'rope':'bar',anchors:mirror(0,210,106),yaw:112,
    sample(t){
      const a=rad*mix(rope?116:105,14,t)
      const p=pose({tilt:rope?17:23,hip:[0,90,-10],ankles:rope?[[14,9,14],[-14,9,-17]]:mirror(14,9,0)})
      const [,y,z]=shoulder(p,1)
      p.hands=mirror(rope?mix(8,24,t):32,y-62*Math.cos(a),z+62*Math.sin(a))
      p.elbows=mirror(.32,-Math.sin(a),-Math.cos(a))
      return p
    }}
}

function leverRow(high=false):Motion {
  return {tool:'machine',machine:'row',yaw:108,bench:{seat:[0,43,0],incline:0,pad:'seat'},sample(t){
    const p=seated(90)
    p.hands=mirror(28,mix(high?149:110,high?103:91,t),mix(high?46:62,16,t))
    p.elbows=mirror(.16,-.85,-1)
    p.grip=[90,-90]
    return p
  }}
}

function longRow(one=false, supported=false,wide=false):Motion {
  return {tool:'landmine',hold:one?'left':wide?undefined:'shared',
    anchors:mirror(one?29:0,6,-140),bench:supported?prone(27,62):undefined,yaw:123,sample(t){
      const p=supported?pose({hip:[0,62,-14],tilt:63,ankles:mirror(26,9,-70)}):pose({hip:[0,82,-19],tilt:73,ankles:mirror(one?14:25,9,0)})
      const y=mix(supported?27:34,supported?62:65,t)
      p.hands=mirror(one?29:wide?19:7,y,Math.sqrt(169**2-(y-6)**2)-140)
      if(one) p.hands[1]=[-12,58,11]
      p.grip=[90,-90]
      p.elbows=mirror(.16,.45,-1)
      return p
    }}
}

function benchRow(): Motion {
  return {tool:'dumbbell',hold:'left',yaw:112,block:{center:[-14,22,3],size:[28,44,130]},
    sample(t){
      const p=pose({hip:[0,89,-9],tilt:84,ankles:[[32,9,-23],[-13,53,-48]],feet:[0,78]})
      p.hands=[[25,32+35*t,41-22*t],[-17,48,52]]
      p.elbows=mirror(.14,.4,-1)
      p.grip=[90,-90]
      return p
    }}
}

export const upper:Library = {
  'alternating-cable-shoulder-press': alternating(overhead('cable',true),'press'),
  'alternating-floor-press': floorPress('alternate'),
  'alternating-kettlebell-press': alternating(military('kettlebell','standard'),'press'),
  'alternating-kettlebell-row': alternating(bentRow('kettlebell',false,true)),
  'alternating-renegade-row': alternating({
    tool:'kettlebell',yaw:128,sample(t) {
      return pose({hip:[0,61,0],tilt:62,ankles:mirror(33,19,-69),feet:[68,68],
        hands:mirror(27,25+32*t,49-17*t),elbows:mirror(.12,.3,-1),grip:[90,-90]})
    },
  }),
  'anti-gravity-press': variant(proneRow('barbell',35),(p,t)=>{
    const [,y,z]=shoulder(p,1)
    p.hands=mirror(32,y-20,z+mix(6,59,t))
    p.elbows=mirror(1,-.3,-1)
  }),
  'arnold-dumbbell-press': military('dumbbell','arnold'),
  'around-the-worlds': around(),
  'barbell-incline-shoulder-raise': protract('barbell'),
  'barbell-rear-delt-row': bentRow('barbell',true),
  'bent-arm-barbell-pullover': pullover('barbell',true),
  'bent-arm-dumbbell-pullover': pullover('dumbbell',true),
  'bent-over-dumbbell-rear-delt-raise-with-head-on-bench': backwardFly('bent'),
  'bent-over-low-pulley-side-lateral': backwardFly('low'),
  'bent-over-one-arm-long-bar-row': longRow(true),
  'bent-over-two-arm-long-bar-row': longRow(false,false,true),
  'bent-over-two-dumbbell-row': bentRow('dumbbell'),
  'bent-over-two-dumbbell-row-with-palms-in': bentRow('dumbbell',false,true),
  'bradford-rocky-presses': bradford(false),
  'butterfly': crossover('machine'),
  'cable-chest-press': press('cable'),
  'cable-crossover': crossover('high'),
  'cable-rear-delt-fly': backwardFly('cable'),
  'cable-rope-rear-delt-rows': cableRow('rope'),
  'cable-shoulder-press': overhead('cable',true),
  'cable-shrugs': {...shrug('barbell'),yaw:135,tool:'cable',attachment:'bar',anchors:mirror(0,5,33)},
  'calf-machine-shoulder-shrug': variant(shrug('machine'),(p,t)=>{p.hands=mirror(23,147+t*7,17)},{machine:'calf'}),
  'close-grip-barbell-bench-press': chest('barbell',0,16),
  'close-grip-dumbbell-press': variant(pullover('dumbbell',false),(p,t)=>{
    p.hands=mirror(5,118-40*t,-50+9*t)
    p.elbows=mirror(.25,-1,.92)
  }),
  'close-grip-ez-bar-press': chest('ez',0,13),
  'close-grip-front-lat-pulldown': lat('close'),
  'decline-barbell-bench-press': chest('barbell',-16),
  'decline-dumbbell-bench-press': chest('dumbbell',-16,41),
  'decline-dumbbell-flyes': chest('dumbbell',-16,0,true,90),
  'decline-smith-press': variant(chest('barbell',-16),p=>{p.hands.forEach(h=>{h[2]=-39})},{machine:'smith'}),
  'dip-machine': {tool:'machine',machine:'dip',bench:bench(83),yaw:72,sample(t){
    const p=seated(83)
    p.hands=mirror(26,100-56*t,16-12*t)
    p.grip=[90,-90]
    p.elbows=mirror(.22,-.58,-1)
    return p
  }},
  'dumbbell-bench-press-with-neutral-grip': chest('dumbbell',0,33,false,90),
  'dumbbell-incline-row': proneRow('dumbbell',39),
  'dumbbell-incline-shoulder-raise': protract('dumbbell'),
  'dumbbell-lying-rear-lateral-raise': backwardFly('flat'),
  'dumbbell-one-arm-shoulder-press': single(overhead('dumbbell'),[-20,56,24]),
  'dumbbell-one-arm-upright-row': single(upright('dumbbell'),[-27,85,4]),
  'dumbbell-shrug': shrug('dumbbell'),
  'elevated-cable-rows': cableRow('elevated'),
  'extended-range-one-arm-kettlebell-floor-press': floorPress('bent'),
  'face-pull': cableRow('face'),
  'flat-bench-cable-flyes': chest('cable',0,0,true,90),
  'front-raise-and-pullover': pullover('barbell',false,false,true),
  'full-range-of-motion-lat-pulldown': lat('cross'),
  'hammer-grip-incline-db-bench-press': chest('dumbbell',32,31,false,90),
  'incline-bench-pull': proneRow('dumbbell',25),
  'incline-cable-chest-press': chest('cable',40,39),
  'incline-cable-flye': chest('cable',45,0,true,90),
  'incline-dumbbell-bench-with-palms-facing-in': chest('dumbbell',38,36,false,90),
  'incline-dumbbell-flyes': chest('dumbbell',32,0,true,90),
  'incline-dumbbell-flyes-with-a-twist': variant(chest('dumbbell',32,0,true,90),(p,t)=>{ p.grip=[t*90,-t*90] }),
  'incline-dumbbell-press': chest('dumbbell',32,42),
  'kettlebell-arnold-press': single(military('kettlebell','arnold'),[-29,82,1]),
  'kettlebell-seated-press': single(military('kettlebell','floor'),[-42,11,20]),
  'kettlebell-seesaw-press': alternating(military('kettlebell','standard'),'seesaw'),
  'kneeling-high-pulley-row': cableRow('kneel'),
  'kneeling-single-arm-high-pulley-row': cableRow('kneelOne'),
  'leg-over-floor-press': floorPress('cross'),
  'leverage-chest-press': press('machine'),
  'leverage-decline-chest-press': press('machine',-21),
  'leverage-high-row': leverRow(true),
  'leverage-incline-chest-press': press('machine',26),
  'leverage-iso-row': leverRow(),
  'leverage-shoulder-press': {...overhead('machine'),machine:'press'},
  'leverage-shrug': {...shrug('machine'),machine:'lever'},
  'low-cable-crossover': crossover('low'),
  'lying-cambered-barbell-row': proneRow('barbell',0),
  'lying-rear-delt-raise': backwardFly('flat',0),
  'lying-t-bar-row': longRow(false,true,true),
  'machine-bench-press': press('machine',3),
  'machine-shoulder-military-press': {...overhead('machine',false,90),machine:'press'},
  'middle-back-shrug': proneRow('dumbbell',36,true),
  'one-arm-dumbbell-bench-press': single(chest('dumbbell',0,41),[-17,56,0]),
  'one-arm-dumbbell-row': benchRow(),
  'one-arm-flat-bench-dumbbell-flye': single(chest('dumbbell',0,0,true,90),[-18,54,1]),
  'one-arm-floor-press': floorPress('bar'),
  'one-arm-kettlebell-floor-press': floorPress('straight'),
  'one-arm-kettlebell-military-press-to-the-side': single(military('kettlebell','side'),[-34,85,4]),
  'one-arm-kettlebell-row': single(bentRow('kettlebell',false,true),[-13,54,14]),
  'one-arm-lat-pulldown': lat('one'),
  'one-arm-long-bar-row': longRow(true),
  'reverse-flyes': backwardFly('incline'),
  'reverse-grip-bent-over-rows': variant(bentRow('barbell'),p=>{p.grip=[180,-180]}),
  'reverse-machine-flyes': backwardFly('machine'),
  'reverse-triceps-bench-press': variant(chest('barbell',0,21),p=>{p.grip=[180,-180]}),
  'rope-straight-arm-pulldown': down(true),
  'seated-barbell-military-press': overhead('barbell'),
  'seated-bent-over-rear-delt-raise': backwardFly('seated'),
  'seated-cable-rows': cableRow('seated'),
  'seated-cable-shoulder-press': overhead('cable'),
  'seated-dumbbell-press': overhead('dumbbell'),
  'seated-one-arm-cable-pulley-rows': cableRow('one'),
  'see-saw-press-alternating-side-press': variant(alternating(overhead('dumbbell',true),'seesaw'),(p,t)=>{
    p.lean=10*(1-2*t)
    p.hands[0][0]+=p.lean
    p.hands[0][1]-=3*(1-t)
    p.hands[1][1]-=3*t
    p.hands[1][0]+=p.lean
  }),
  'shotgun-row': cableRow('shotgun'),
  'single-arm-cable-crossover': crossover('single'),
  'smith-incline-shoulder-raise': protract('barbell',true),
  'standing-alternating-dumbbell-press': alternating(overhead('dumbbell',true),'press'),
  'standing-bradford-press': bradford(true),
  'standing-cable-chest-press': press('cable',0,true),
  'standing-dumbbell-press': overhead('dumbbell',true),
  'standing-dumbbell-upright-row': upright('dumbbell'),
  'standing-military-press': overhead('barbell',true),
  'standing-palm-in-one-arm-dumbbell-press': single(overhead('dumbbell',true,90),[-27,81,2]),
  'standing-palms-in-dumbbell-press': overhead('dumbbell',true,90),
  'straight-arm-dumbbell-pullover': pullover('dumbbell',false),
  'straight-arm-pulldown': down(false),
  'straight-bar-bench-mid-rows': variant(bentRow('barbell'),p=>{
    p.hip[1]+=38
    for(const point of [...p.ankles,...p.hands]) point[1]+=38
  },{block:{center:[0,19,0],size:[41,38,109]}}),
  'svend-press': {tool:'plate',hold:'shared',yaw:49,sample:t=>pose({
    hands:mirror(3,135,20+t*41),elbows:mirror(1,-1,-.3),
  })},
  't-bar-row-with-handle': longRow(),
  'two-arm-kettlebell-military-press': military('kettlebell','standard'),
  'two-arm-kettlebell-row': bentRow('kettlebell',false,true),
  'underhand-cable-pulldowns': lat('reverse'),
  'upright-barbell-row': upright('barbell'),
  'upright-cable-row': {...upright('cable'),yaw:41},
  'v-bar-pulldown': lat('v'),
  'wide-grip-barbell-bench-press': chest('barbell',0,47),
  'wide-grip-decline-barbell-bench-press': chest('barbell',-16,47),
  'wide-grip-decline-barbell-pullover': pullover('barbell',true,true),
}
