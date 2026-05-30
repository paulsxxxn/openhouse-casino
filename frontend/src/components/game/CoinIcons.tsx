export function HouseIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      {/* Chimney shaft — drawn first so roof polygon masks its base */}
      <rect x="23" y="3" width="5" height="16" rx="0.5" fill="currentColor"/>
      {/* Chimney cap — wider than shaft */}
      <rect x="21" y="1" width="9" height="4" rx="0.5" fill="currentColor" fillOpacity="0.85"/>
      {/* Roof — covers chimney base, making chimney appear attached */}
      <polygon points="18,5 2,19 34,19" fill="currentColor"/>
      <line x1="2" y1="19" x2="18" y2="5" stroke="rgba(255,255,255,0.15)" strokeWidth="0.8"/>
      {/* Walls */}
      <rect x="3" y="19" width="30" height="15" rx="1" fill="currentColor" fillOpacity="0.82"/>
      {/* Door */}
      <rect x="13" y="25" width="10" height="9" rx="1" fill="currentColor" fillOpacity="0.22"/>
      {/* Windows */}
      <rect x="5"  y="21" width="6" height="5" rx="0.5" fill="currentColor" fillOpacity="0.22"/>
      <rect x="25" y="21" width="6" height="5" rx="0.5" fill="currentColor" fillOpacity="0.22"/>
    </svg>
  );
}

export function HexChainIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      {/* Outer hex — center (18,18) r=12 */}
      <polygon
        points="28.4,12 28.4,24 18,30 7.6,24 7.6,12 18,6"
        fill="currentColor" fillOpacity="0.85"
      />
      {/* Inner hex ring */}
      <polygon
        points="24.1,14.5 24.1,21.5 18,25 11.9,21.5 11.9,14.5 18,11"
        fill="none" stroke="currentColor" strokeWidth="1" opacity="0.35"
      />
      {/* Node circles at each outer vertex */}
      {([[28.4,12],[28.4,24],[18,30],[7.6,24],[7.6,12],[18,6]] as [number,number][]).map(([x,y],i) => (
        <circle key={i} cx={x} cy={y} r="2.5" fill="currentColor" fillOpacity="0.5"/>
      ))}
      {/* Center node */}
      <circle cx="18" cy="18" r="2.8" fill="currentColor" fillOpacity="0.4"/>
    </svg>
  );
}
