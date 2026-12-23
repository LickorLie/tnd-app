import React from 'react';

// Extra kerstsfeer: een sneeuwhoop in de hoek en af en toe een slee met rendieren
// die over de bovenkant vliegt. Puur decoratief: altijd pointer-events-none en
// buiten de leesruimte van de kaart, zodat het spel nooit in de weg zit.
const XmasDecor: React.FC = () => (
  <>
    <div className="fixed bottom-0 left-0 z-[2] pointer-events-none" aria-hidden="true">
      <div className="xmas-snowpile" />
      <span className="absolute bottom-3 left-2 text-[22px] -rotate-6">🎄</span>
    </div>
    <div className="fixed bottom-0 right-0 z-[2] pointer-events-none" aria-hidden="true">
      <div className="xmas-snowpile" />
      <span className="absolute bottom-3 right-2 text-[20px] rotate-6">⛄</span>
    </div>

    <div className="fixed left-0 top-1 z-0 pointer-events-none xmas-sleigh" aria-hidden="true">
      <span className="text-[22px] whitespace-nowrap opacity-70">🦌🦌🛷🎅</span>
    </div>
  </>
);

export default XmasDecor;
