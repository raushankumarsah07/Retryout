import { useTheme } from '../context/ThemeContext.jsx';

const PALETTES = {
  dark: { fg: '#F5F7FA', muted: '#9AA4B2', grid: 'rgba(255,255,255,0.07)', cursor: 'rgba(124,92,255,0.10)', track: 'rgba(255,255,255,0.06)' },
  light: { fg: '#0B0F19', muted: '#556072', grid: 'rgba(11,15,25,0.08)', cursor: 'rgba(124,92,255,0.08)', track: 'rgba(11,15,25,0.06)' },
};

/** Theme-aware colours for recharts (SVG attributes cannot read CSS variables reliably). */
export function useChartTheme() {
  const { theme } = useTheme();
  return PALETTES[theme] || PALETTES.dark;
}

export const axisTick = (c, size = 12) => ({ fill: c.muted, fontSize: size, fontFamily: 'Inter, system-ui, sans-serif' });
