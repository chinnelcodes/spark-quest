// Night trail scenes: one illustration per Spark Trail chapter (358 x 170 artwork).
function sceneSVG(ch,uid){
  const id=(n)=>`${n}${uid||''}`;
  const duck=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 14 Q0 6 8 6 L12 6 Q13 0 17 1 Q20 2 19 5 L22 6 L19 7 Q18 13 12 14 Z" fill="#f4f1ff"/></g>`;
  const tree=(x,y,s,c)=>`<g transform="translate(${x} ${y}) scale(${s})"><rect x="-2" y="0" width="4" height="16" fill="#3b2414"/><circle cx="0" cy="-6" r="13" fill="${c}"/><circle cx="-8" cy="0" r="8" fill="${c}"/><circle cx="8" cy="0" r="8" fill="${c}"/></g>`;
  const lantern=(x,y)=>`<circle cx="${x}" cy="${y}" r="34" fill="url(#${id('glow')})"/><path d="M${x-6} ${y-10} h12 l-2 22 h-8 Z" fill="#ffb347"/><path d="M${x} ${y-20} Q${x+5} ${y-13} ${x} ${y-6} Q${x-5} ${y-13} ${x} ${y-20} Z" fill="#fff3c4"/>`;
  const art=[
    // 0 Trailhead: signpost and a path
    `<path d="M0 150 Q180 136 358 146 L358 170 L0 170 Z" fill="#1a103a"/><path d="M200 170 Q215 150 250 140" stroke="#ffcf8a" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round" fill="none"/>
     <rect x="262" y="96" width="5" height="50" fill="#5b3a22"/><path d="M240 102 h44 l8 7 l-8 7 h-44 Z" fill="#8a5a33"/><path d="M246 120 h36 l-6 6 l6 6 h-36 Z" fill="#7a4d2b"/>${lantern(90,118)}`,
    // 1 Duck Pond
    `<path d="M0 140 Q120 128 200 136 T358 132 L358 170 L0 170 Z" fill="#1a103a"/><ellipse cx="210" cy="150" rx="120" ry="14" fill="#5a8fc4" opacity=".6"/>${duck(184,134,1)}${duck(214,140,.7)}${duck(236,143,.55)}${lantern(84,118)}`,
    // 2 Maple Grove
    `<path d="M0 142 Q180 130 358 140 L358 170 L0 170 Z" fill="#1a103a"/>${tree(190,118,1.4,'#e2673c')}${tree(235,124,1.1,'#f08a3e')}${tree(280,116,1.5,'#c9502f')}${tree(320,126,1,'#f2a14a')}${lantern(84,118)}`,
    // 3 Rope Bridge over a gorge
    `<path d="M0 132 L150 128 L162 170 L0 170 Z" fill="#1a103a"/><path d="M236 170 L248 128 L358 132 L358 170 Z" fill="#1a103a"/>
     <path d="M150 124 Q199 146 248 124" stroke="#c99a62" stroke-width="3" fill="none"/><path d="M150 112 Q199 134 248 112" stroke="#c99a62" stroke-width="2" fill="none"/>
     ${[160,172,184,196,208,220,232,242].map((x,i)=>`<line x1="${x}" y1="${126+Math.sin((x-150)/98*Math.PI)*10}" x2="${x}" y2="${114+Math.sin((x-150)/98*Math.PI)*10}" stroke="#a87b4a" stroke-width="2"/>`).join('')}${lantern(84,112)}`,
    // 4 Waterfall
    `<path d="M240 40 L358 40 L358 170 L240 170 Z" fill="#26174f"/><path d="M262 40 Q258 100 266 150" stroke="#cfe6ff" stroke-width="10" fill="none" opacity=".85"/><path d="M280 40 Q276 100 284 150" stroke="#a8d0ff" stroke-width="6" fill="none" opacity=".7"/>
     <ellipse cx="270" cy="152" rx="70" ry="12" fill="#5a8fc4" opacity=".6"/><circle cx="250" cy="146" r="10" fill="#dfeeff" opacity=".35"/><circle cx="292" cy="148" r="12" fill="#dfeeff" opacity=".3"/><path d="M0 148 Q120 138 230 146 L230 170 L0 170 Z" fill="#1a103a"/>${lantern(90,120)}`,
    // 5 Lookout Hill: a far-off trailhead and the dragon's ridge
    `<path d="M0 170 L0 120 Q90 86 180 120 L180 170 Z" fill="#1a103a"/><rect x="88" y="78" width="3" height="20" fill="#ffcf8a"/><path d="M91 78 l14 4 l-14 4 Z" fill="#ff6b4a"/>
     <path d="M200 150 Q280 144 358 150 L358 170 L200 170 Z" fill="#20144a"/><circle cx="300" cy="146" r="2" fill="#ffcf8a"/><path d="M296 96 q10 -10 22 -2 q6 -8 14 0 l-6 6 q-12 -4 -24 4 Z" fill="#120a2c"/>${lantern(150,112)}`,
    // 6 Lakeside Cabin
    `<ellipse cx="120" cy="152" rx="120" ry="14" fill="#5a8fc4" opacity=".55"/><path d="M60 148 q20 6 40 0" stroke="#c99a62" stroke-width="4" fill="none"/><path d="M180 140 Q270 130 358 138 L358 170 L180 170 Z" fill="#1a103a"/>
     <path d="M230 140 V112 L262 92 L294 112 V140 Z" fill="#5b3a22"/><path d="M224 114 L262 88 L300 114" stroke="#3b2414" stroke-width="5" fill="none"/><rect x="246" y="116" width="14" height="12" fill="#ffd27a"/><rect x="268" y="120" width="12" height="20" fill="#3b2414"/>${lantern(150,118)}`,
    // 7 Mountain Pass: snowy peaks and wind
    `<path d="M150 170 L220 70 L270 130 L310 80 L358 140 L358 170 Z" fill="#2a1a58"/><path d="M220 70 L236 92 L228 88 L220 96 L212 88 L206 90 Z" fill="#eef"/><path d="M310 80 L322 98 L314 94 L306 100 L300 96 Z" fill="#eef"/>
     <path d="M20 60 q30 -10 60 0" stroke="#cfc7ff" stroke-width="2" fill="none" opacity=".6"/><path d="M40 76 q40 -12 80 0" stroke="#cfc7ff" stroke-width="2" fill="none" opacity=".5"/><path d="M0 150 Q100 138 200 146 L200 170 L0 170 Z" fill="#1a103a"/>${lantern(90,122)}`,
    // 8 Stone Stairs
    `<path d="M150 170 V156 H180 V142 H210 V128 H240 V114 H270 V100 H300 V86 H330 V72 H358 V170 Z" fill="#3a2d5e"/>
     ${[156,142,128,114,100,86,72].map((y,i)=>`<line x1="${150+i*30}" y1="${y}" x2="${180+i*30}" y2="${y}" stroke="#7c6fb0" stroke-width="2"/>`).join('')}<path d="M0 156 Q80 146 150 156 L150 170 L0 170 Z" fill="#1a103a"/>${lantern(86,126)}`,
    // 9 Cloud Camp: above the clouds, beacon in sight
    `<path d="M260 60 L290 20 L320 60 Z" fill="#2a1a58"/><circle cx="290" cy="22" r="6" fill="#ffd27a" opacity=".8"/>
     <g fill="#e9e4ff" opacity=".9"><circle cx="40" cy="150" r="26"/><circle cx="90" cy="140" r="30"/><circle cx="150" cy="150" r="26"/><circle cx="210" cy="142" r="32"/><circle cx="270" cy="152" r="26"/><circle cx="330" cy="144" r="30"/><rect x="0" y="150" width="358" height="20"/></g>
     <path d="M150 128 L174 98 L198 128 Z" fill="#ff8a5c"/><path d="M174 98 L174 128" stroke="#7a2d14" stroke-width="2"/>${lantern(100,106)}`,
    // 10 Summit Peak: the beacon blazes
    `<circle cx="179" cy="70" r="70" fill="url(#${id('glow')})"/><path d="M60 170 L179 82 L298 170 Z" fill="#2a1a58"/><rect x="167" y="72" width="24" height="12" fill="#6b4a2e"/>
     <path d="M179 20 Q200 48 190 66 Q186 76 179 76 Q172 76 168 66 Q158 48 179 20 Z" fill="#ff6b4a"/><path d="M179 38 Q190 54 184 66 Q182 72 179 72 Q176 72 174 66 Q168 54 179 38 Z" fill="#ffd23f"/>
     ${[[-50,-10],[50,-10],[-40,-40],[40,-40]].map(([dx,dy])=>`<line x1="${179+dx*0.5}" y1="${50+dy*0.5}" x2="${179+dx}" y2="${50+dy}" stroke="#ffd27a" stroke-width="3" stroke-linecap="round" opacity=".8"/>`).join('')}`,
  ][ch]||'';
  const stars=[[40,26,1.6],[92,14,1.2],[150,34,1.4],[300,20,1.6],[330,48,1.1],[250,40,1.2],[200,12,1],[120,52,1]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`).join('');
  return `<svg class="scene" viewBox="0 0 358 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<defs><linearGradient id="${id('sky')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1140"/><stop offset=".7" stop-color="#43277a"/><stop offset="1" stop-color="#c8607a"/></linearGradient>
<radialGradient id="${id('glow')}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd27a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs>
<rect width="358" height="170" fill="url(#${id('sky')})"/>${stars}
<path d="M0 112 L60 78 L110 104 L170 66 L230 100 L290 74 L358 104 L358 170 L0 170 Z" fill="#24164d"/>
<path d="M0 126 L90 96 L150 118 L230 88 L300 116 L358 98 L358 170 L0 170 Z" fill="#1d1240" opacity=".9"/>${art}</svg>`;
}
