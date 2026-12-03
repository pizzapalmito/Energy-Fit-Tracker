/** A small, decorative line drawing for the session journal's empty state. */
export function LogbookArt() {
  return <svg width="250" height="168" viewBox="0 0 250 168" fill="none" aria-hidden="true" focusable="false">
    <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <g transform="rotate(-9 120 85)">
        <path d="M52 30h128v111H52a5 5 0 0 1-5-5V35a5 5 0 0 1 5-5Z" fill="var(--surface-raised)" />
        <path d="M51 24h125v111H51a5 5 0 0 1-5-5V29a5 5 0 0 1 5-5Z" fill="var(--surface)" />
        <path d="M61 24v111" opacity=".44" />
        {[37,55,73,91,109,126].map(y => <path key={y} d={`M51 ${y}h-8a4 4 0 0 1 0-8h5`} />)}
        <path d="M76 42h49M76 48h30" strokeWidth="2.5" />
        <g opacity=".46"><path d="M76 61h82M76 77h82M76 93h82M76 109h82M76 125h82M110 61v64M138 61v64" /></g>
        <g stroke="var(--accent)" strokeWidth="2"><path d="m145 69 3 3 6-7m-9 20 3 3 6-7m-9 20 3 3 6-7" /></g>
      </g>
      <g transform="rotate(28 182 94)" fill="var(--surface-raised)"><path d="M178 48h8v78l-4 12-4-12zM178 57h8M178 124h8M182 57v67" /></g>
    </g>
  </svg>
}
