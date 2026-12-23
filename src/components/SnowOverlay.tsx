import React, { useMemo } from 'react';

// Site-brede sneeuw voor de kerstperiode. Subtiel tijdens het spel (niet afleiden
// van de vraag), iets voller op de menu's/tussen de rondes door.
const SnowOverlay: React.FC<{ festive?: boolean }> = ({ festive = false }) => {
  const count = festive ? 28 : 14;

  const flakes = useMemo(() => Array.from({ length: count }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    size: 4 + Math.random() * (festive ? 10 : 6),
    duration: 9 + Math.random() * 8,
    delay: -Math.random() * 16,
    drift: (Math.random() - 0.5) * 60,
    opacity: festive ? 0.55 + Math.random() * 0.4 : 0.25 + Math.random() * 0.25,
  })), [count, festive]);

  return (
    <div className="fixed inset-0 z-[45] overflow-hidden pointer-events-none" aria-hidden="true">
      {flakes.map(f => (
        <span
          key={f.id}
          className="snowflake"
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            ['--drift' as string]: `${f.drift}px`,
          }}
        />
      ))}
    </div>
  );
};

export default SnowOverlay;
