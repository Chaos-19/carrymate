export function BackgroundOrbs() {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none">
      {/* Purple orb - top right */}
      <div 
        className="orb-purple w-96 h-96 -top-20 -right-20 animate-pulse-slow"
        style={{ animationDelay: '0s' }}
      />
      {/* Orange orb - bottom left */}
      <div 
        className="orb-orange w-80 h-80 bottom-20 -left-20 animate-pulse-slow"
        style={{ animationDelay: '1s' }}
      />
      {/* Blue orb - center right */}
      <div 
        className="orb-blue w-64 h-64 top-1/2 -right-10 animate-pulse-slow"
        style={{ animationDelay: '2s' }}
      />
    </div>
  );
}
