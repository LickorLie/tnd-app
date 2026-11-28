import React from 'react';
import { Btn } from './ui';

interface AgeGateProps {
  onConfirm: () => void;
  onDecline: () => void;
}

const AgeGate: React.FC<AgeGateProps> = ({ onConfirm, onDecline }) => (
  <div className="h-screen-safe bg-cream bg-sheen flex items-center justify-center p-5">
    <div className="max-w-md w-full">
      <h1 className="font-serif font-medium text-[48px] leading-none mb-6">
        Lick <i className="wm-or text-rouge-display">or</i><br />Lie
      </h1>
      <p className="text-[12px] font-bold tracking-[0.12em] uppercase text-rouge-text mb-2">Adults only · 18+</p>
      <p className="text-muted mb-6 text-[16px] leading-[1.55]">
        This game contains sexual content and is only meant for people aged 18 or older.
        By continuing you confirm that you and all players are at least 18.
      </p>
      <div className="flex flex-col gap-2.5">
        <Btn variant="primary" full onClick={onConfirm}>I am 18 or older 😈</Btn>
        <Btn full onClick={onDecline}>I am under 18</Btn>
      </div>
    </div>
  </div>
);

export default AgeGate;
