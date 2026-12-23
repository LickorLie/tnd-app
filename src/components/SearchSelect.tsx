import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Search } from 'lucide-react';

/* Uitklaplijst waarin je ook kunt typen om te zoeken (werkt ook op iPhone,
   waar een gewone <select> geen typen toestaat). */
export type Option = { value: string; label: string; hint?: string };

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const SearchSelect: React.FC<{
  label: string;
  value: string;
  options: Option[];
  onChange: (v: string) => void;
  placeholder?: string;
}> = ({ label, value, options, onChange, placeholder = 'Search…' }) => {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const current = options.find(o => o.value === value);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      const t = e.target as Node;
      if (box.current?.contains(t) || listRef.current?.contains(t)) return;
      setOpen(false); setQ('');
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  useEffect(() => {
    if (!open || !box.current) return;
    const place = () => { if (box.current) { const r = box.current.getBoundingClientRect(); setPos({ top: r.bottom + 4, left: r.left, width: r.width }); } };
    place();
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => { window.removeEventListener('scroll', place, true); window.removeEventListener('resize', place); };
  }, [open]);

  const list = q ? options.filter(o => norm(o.label).includes(norm(q))) : options;
  const pick = (v: string) => { onChange(v); setOpen(false); setQ(''); };

  return (
    <div ref={box} className="relative mb-3">
      <label className="block text-[13px] font-semibold mb-1">{label}</label>
      <div className={`flex items-center h-12 px-3 gap-2 rounded-field bg-paper border ${open ? 'border-2 border-focus' : 'border-sand-strong hover:border-muted'}`}>
        <Search size={16} strokeWidth={1.75} className="shrink-0 text-muted" />
        <input
          value={open ? q : current?.label || ''}
          onChange={e => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={e => { if (e.key === 'Enter' && list[0]) { e.preventDefault(); pick(list[0].value); } if (e.key === 'Escape') { setOpen(false); setQ(''); } }}
          placeholder={open ? `Type to search${current ? ` (now: ${current.label})` : ''}` : placeholder}
          aria-label={label}
          role="combobox"
          aria-expanded={open}
          className="flex-1 min-w-0 bg-transparent outline-none text-[16px] placeholder:text-muted"
        />
        <button type="button" aria-label={`Open ${label} list`} onClick={() => setOpen(o => !o)} className="shrink-0 text-muted">
          <ChevronDown size={18} strokeWidth={1.75} className={`transition ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>
      {open && pos && createPortal(
        <ul ref={listRef} role="listbox" className="fixed z-50 max-h-60 overflow-y-auto rounded-field bg-paper border border-sand-strong shadow-lg py-1" style={{ top: pos.top, left: pos.left, width: pos.width }}>
          {list.length ? list.map(o => (
            <li key={o.value || '_all'}>
              <button type="button" role="option" aria-selected={o.value === value} onClick={() => pick(o.value)}
                className={`w-full text-left px-3 py-2.5 text-[15px] hover:bg-paper-hover flex justify-between gap-2 ${o.value === value ? 'font-semibold' : ''}`}>
                <span>{o.label}</span>{o.hint && <span className="text-muted text-[13px]">{o.hint}</span>}
              </button>
            </li>
          )) : <li className="px-3 py-2.5 text-[14px] text-muted">Nothing found for “{q}”</li>}
        </ul>,
        document.body
      )}
    </div>
  );
};
export default SearchSelect;
