import React from 'react';

const Bottle: React.FC = () => (
  <svg viewBox="0 0 60 200" className="h-full w-auto" aria-hidden="true">
    <path d="M23 12h14v44c0 16 15 20 15 42v88a8 8 0 0 1-8 8H16a8 8 0 0 1-8-8V98c0-22 15-26 15-42z" fill="#7A0F2E" />
    <path d="M43 78c4 7 4 12 4 20v84" fill="none" stroke="#F6EBDD" strokeOpacity=".35" strokeWidth="2.5" strokeLinecap="round" />
    <rect x="21" y="4" width="18" height="16" rx="3" fill="#E9C46A" />
    <rect x="8" y="112" width="44" height="46" fill="#F6EBDD" />
    <text x="30" y="132" textAnchor="middle" fontSize="11" fontWeight="600" fontFamily="Fraunces, serif" fill="#2B1424">Lick <tspan fontStyle="italic" fill="#C43D5C">or</tspan></text>
    <text x="30" y="147" textAnchor="middle" fontSize="11" fontWeight="600" fontFamily="Fraunces, serif" fill="#2B1424">Lie</text>
  </svg>
);

export default Bottle;
