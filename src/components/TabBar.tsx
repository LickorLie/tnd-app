import React from 'react';
import { Dices, CalendarDays, Gift, MoreHorizontal } from 'lucide-react';

export type Tab = 'play' | 'agenda' | 'deals' | 'more';

const TABS: { id: Tab; label: string; Icon: React.FC<{ size?: number; strokeWidth?: number }> }[] = [
  { id: 'play', label: 'Play', Icon: Dices },
  { id: 'agenda', label: 'Agenda', Icon: CalendarDays },
  { id: 'deals', label: 'Deals', Icon: Gift },
  { id: 'more', label: 'More', Icon: MoreHorizontal },
];

const TabBar: React.FC<{ active: Tab; onChange: (t: Tab) => void; dot?: Partial<Record<Tab, boolean>> }> = ({ active, onChange, dot = {} }) => (
  <nav className="shrink-0 border-t border-sand bg-paper pb-safe">
    <div className="mx-auto max-w-2xl flex justify-around pt-2">
      {TABS.map(({ id, label, Icon }) => {
        const on = id === active;
        return (
          <button
            key={id}
            onClick={() => onChange(id)}
            className={`relative flex flex-col items-center gap-0.5 min-w-[64px] py-1 text-[11px] font-semibold rounded-btn transition active:scale-[0.96] ${on ? 'text-rouge-text' : 'text-muted'}`}
            aria-current={on ? 'page' : undefined}
          >
            {on && <span aria-hidden="true" className="absolute -top-2 w-5 h-[3px] rounded-full bg-rouge-display tab-glow" />}
            <span className="relative">
              <Icon size={22} strokeWidth={1.5} />
              {dot[id] && !on && <span aria-label="new" className="absolute -top-0.5 -right-1 w-2.5 h-2.5 rounded-full bg-rouge-display ring-2 ring-paper" />}
            </span>
            {label}
          </button>
        );
      })}
    </div>
  </nav>
);

export default TabBar;
