/** Original vector artwork for the session cover. All markings are decorative. */
export function WeightPlates() {
  return (
    <svg viewBox="0 0 360 300" fill="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="plate-side" x2=".78" y2="1" gradientUnits="objectBoundingBox">
          <stop stopColor="#6d796f" /><stop offset=".4" stopColor="#3c4842" /><stop offset=".72" stopColor="#17221d" /><stop offset="1" stopColor="#435148" />
        </linearGradient>
        <linearGradient id="plate-face" x1="0" y1="0" x2=".95" y2="1">
          <stop stopColor="#829287" /><stop offset=".32" stopColor="#627267" /><stop offset=".66" stopColor="#47584d" /><stop offset="1" stopColor="#34453a" />
        </linearGradient>
        <linearGradient id="plate-metal" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#455950" /><stop offset=".2" stopColor="#b9c9bd" /><stop offset=".38" stopColor="#899d8e" /><stop offset=".76" stopColor="#536658" /><stop offset="1" stopColor="#233328" />
        </linearGradient>
        <g id="weight-disc">
          <circle cy="8" r="83" fill="url(#plate-side)" stroke="#1d2c22" strokeWidth="1.4" />
          <circle cy="3.5" r="82.5" stroke="#899888" strokeOpacity=".38" />
          <circle r="82.5" fill="url(#plate-face)" stroke="#91a393" strokeWidth="1.3" />
          <circle r="77.4" stroke="#bac6b6" strokeOpacity=".55" />
          <circle r="73.8" stroke="#233829" strokeOpacity=".75" strokeWidth="1.5" />
          {[0, 120, 240].map(angle => <g key={angle} transform={`rotate(${angle})`}>
            <path d="M-32 -54 Q0 -72 32 -54 Q39 -49 32 -41 Q29 -37 22 -41 Q0 -52 -22 -41 Q-30 -37 -34 -44 Q-38 -50 -32 -54Z" fill="#26392c" stroke="#a2b3a2" strokeWidth="1.3"/>
            <path d="M-31 -53 Q0 -69 31 -53" stroke="#18291e" strokeWidth="4" strokeLinecap="round"/>
          </g>)}
          <circle r="33" fill="#536658" stroke="#91a38f" /><circle r="27" stroke="#293c30" />
          <circle r="15.5" fill="#233228" stroke="#93a791" strokeWidth="2"/>
        </g>
      </defs>
      <g transform="rotate(-24 188 155)">
        <path d="M29 144h99v18H29q-8-9 0-18Z" fill="url(#plate-metal)" stroke="#627763" />
        {[96, 115, 134].map((x, i) => <g key={x} transform={`translate(${x} 153) matrix(.55 -.13 .03 1.22 0 0)`} opacity={.67 + .1 * i}><use href="#weight-disc" /></g>)}
        <g transform="translate(157 153) matrix(.55 -.13 .03 1.22 0 0)"><use href="#weight-disc" /></g>
        <path d="M157 140 286 140 286 164 157 166q-12-12 0-26Z" fill="url(#plate-metal)" stroke="#637c69" strokeWidth="1.2" />
        {Array.from({length: 22}, (_, i) => <path key={i} d={`M${187+i*4} 141q-5 10 0 22`} stroke="#374d3e" strokeOpacity=".54" strokeWidth=".9"/>)}
        <ellipse cx="286" cy="152" rx="6.4" ry="12.2" fill="#768d78" stroke="#afbfae" /><ellipse cx="286" cy="152" rx="2.4" ry="5.2" fill="#22392c" />
      </g>
    </svg>
  )
}
