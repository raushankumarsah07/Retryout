import { cn, initials } from '../../lib/utils.js';

export const AVATAR_PRESETS = {
  aurora: 'linear-gradient(135deg, #7C5CFF, #22D3EE)',
  sunset: 'linear-gradient(135deg, #FF4D6D, #FFB020)',
  ocean: 'linear-gradient(135deg, #2563EB, #22D3EE)',
  forest: 'linear-gradient(135deg, #00E5A8, #0EA5E9)',
  candy: 'linear-gradient(135deg, #EC4899, #7C5CFF)',
  ember: 'linear-gradient(135deg, #F97316, #FF4D6D)',
  midnight: 'linear-gradient(135deg, #312E81, #7C5CFF)',
  lime: 'linear-gradient(135deg, #84CC16, #00E5A8)',
};

const PRESET_KEYS = Object.keys(AVATAR_PRESETS);

function hashString(str = '') {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function Avatar({ user, size = 36, className, ring = false }) {
  const name = user?.name || 'Retryout user';
  const avatar = user?.avatar || '';
  const dimension = { width: size, height: size };
  const ringClass = ring ? 'ring-2 ring-primary/60 ring-offset-2 ring-offset-bg' : '';

  if (avatar.startsWith('https://')) {
    return (
      <img
        src={avatar}
        alt={`${name}'s avatar`}
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        loading="lazy"
        className={cn('shrink-0 rounded-full object-cover', ringClass, className)}
        style={dimension}
      />
    );
  }

  const presetKey = avatar.startsWith('preset:') ? avatar.slice(7) : PRESET_KEYS[hashString(user?.id || name) % PRESET_KEYS.length];
  const background = AVATAR_PRESETS[presetKey] || AVATAR_PRESETS.aurora;
  return (
    <span
      role="img"
      aria-label={`${name}'s avatar`}
      className={cn('inline-grid shrink-0 place-items-center rounded-full font-display font-bold text-white', ringClass, className)}
      style={{ ...dimension, background, fontSize: Math.max(10, size * 0.38) }}
    >
      {initials(name)}
    </span>
  );
}
