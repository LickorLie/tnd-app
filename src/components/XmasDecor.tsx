import React from 'react';

// Extra kerstsfeer: sneeuwhopen onderaan het startscherm en af en toe een slee met
// rendieren die over de bovenkant vliegt. Puur decoratief. De sneeuw ligt achter alle
// inhoud (-z-10 binnen de 'isolate' van App) en boven de menubalk, en alleen op het
// startscherm: daar staat onderaan geen tekst of knop.
const XmasDecor: React.FC<{ piles: boolean }> = ({ piles }) => (
  <>
    {piles && (
      <>
        <div className="fixed xmas-above-tabs left-0 -z-10 pointer-events-none" aria-hidden="true">
          <div className="xmas-snowpile" />
          <span className="absolute bottom-3 left-2 text-[22px] -rotate-6">🎄</span>
        </div>
        <div className="fixed xmas-above-tabs right-0 -z-10 pointer-events-none" aria-hidden="true">
          <div className="xmas-snowpile" />
          <span className="absolute bottom-3 right-2 text-[20px] rotate-6">⛄</span>
        </div>
      </>
    )}

    <div className="fixed left-0 top-1 z-0 pointer-events-none xmas-sleigh" aria-hidden="true">
      <span className="text-[22px] whitespace-nowrap opacity-70">🦌🦌🛷🎅</span>
    </div>
  </>
);

export default XmasDecor;
