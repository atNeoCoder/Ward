'use client';

import Image from 'next/image';

export const HudIcon = () => {
  return (
    <div className="relative w-72 h-72 flex items-center justify-center">
      <Image
        src="/icons/Hud.svg"
        alt="HUD Icon"
        layout="fill"
        objectFit="contain"
      />
      <span className="absolute font-headline text-white text-lg font-bold select-none">
        SURVIVAL
      </span>
    </div>
  );
};
