import React, { useState } from 'react';
import { getFighterProfile } from '../game/roster';
import { FIGHTER_PORTRAITS } from '../game/stages';
import type { PartyId } from '../game/types';

interface FighterAvatarProps {
  partyId: PartyId;
  size?: number;
  className?: string;
}

export const FighterAvatar: React.FC<FighterAvatarProps> = ({
  partyId,
  size = 84,
  className = '',
}) => {
  const f = getFighterProfile(partyId);
  const portraitUrl = FIGHTER_PORTRAITS[partyId];
  const [imgFailed, setImgFailed] = useState(false);

  const portraitTransform = 'object-top';

  return (
    <div
      style={
        {
          '--avatar-size': `${size}px`,
          borderColor: f.palette.accent,
          backgroundColor: f.palette.secondary,
        } as React.CSSProperties
      }
      className={`relative w-[var(--avatar-size)] h-[var(--avatar-size)] rounded-xl border-2 overflow-hidden shrink-0 flex items-center justify-center ${className}`}
    >
      {!imgFailed && portraitUrl ? (
        <img
          src={portraitUrl}
          alt={f.fighterName}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`w-full h-full object-cover ${portraitTransform}`}
        />
      ) : (
        <span
          className="font-display font-extrabold text-white"
          style={{ fontSize: Math.max(12, Math.round(size * 0.28)) }}
        >
          {f.partyShort}
        </span>
      )}
    </div>
  );
};
