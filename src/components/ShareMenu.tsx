import React, { useEffect, useState } from 'react';
import { Camera, MessageCircle, Video, MessageSquare, Phone, Share2 } from 'lucide-react';
import { Sheet } from './ui';

interface ShareMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onShare: (platform: string) => Promise<boolean>; // true = link gekopieerd
}

const shareOptions = [
  { id: 'snapchat', icon: Camera, label: 'Snapchat', emoji: '👻' },
  { id: 'instagram', icon: MessageCircle, label: 'Instagram', emoji: '📸' },
  { id: 'tiktok', icon: Video, label: 'TikTok', emoji: '🎵' },
  { id: 'whatsapp', icon: MessageSquare, label: 'WhatsApp', emoji: '💬' },
  { id: 'sms', icon: Phone, label: 'SMS', emoji: '📱' },
  { id: 'other', icon: Share2, label: 'Other', emoji: '📩' },
];

const ShareMenu: React.FC<ShareMenuProps> = ({ isOpen, onClose, onShare }) => {
  const [copied, setCopied] = useState(false);
  useEffect(() => { if (!isOpen) setCopied(false); }, [isOpen]);
  return (
  <Sheet open={isOpen} onClose={onClose} title="Share the game">
    <div className="grid grid-cols-2 gap-2">
      {shareOptions.map(o => (
        <button
          key={o.id}
          onClick={async () => setCopied(await onShare(o.id))}
          className="flex items-center gap-3 p-4 rounded-btn bg-paper border border-sand text-left hover:bg-paper-hover active:scale-[0.98] transition duration-[120ms]"
        >
          <span className="w-10 h-10 rounded-full bg-blush text-on-soft flex items-center justify-center shrink-0"><o.icon size={20} strokeWidth={1.5} /></span>
          <span className="text-[15px] font-semibold">{o.label} <span aria-hidden="true">{o.emoji}</span></span>
        </button>
      ))}
    </div>
    <p role="status" className="text-center text-[13px] text-muted mt-4">{copied ? 'Link copied ✓ Paste it in your app.' : 'Share this game with your friends 😏'}</p>
  </Sheet>
  );
};

export default ShareMenu;
