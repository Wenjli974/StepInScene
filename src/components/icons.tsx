/** 线条图标。描边样式统一写在 base.css 的 svg 规则里。 */

export const BackIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M14 6l-6 6 6 6" />
  </svg>
);

export const NextIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M10 6l6 6-6 6" />
  </svg>
);

export const SpeakerIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path className="fill" d="M4 9v6h4l5 4V5L8 9H4z" />
    <path d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" />
  </svg>
);

export const BulbIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.3 1 2.1h5c0-.8.4-1.6 1-2.1A6 6 0 0012 3z" />
  </svg>
);

export const PencilIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 20l1-4L16 5l3 3L8 19l-4 1z" />
  </svg>
);

export const FullscreenIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  </svg>
);

export const HomeIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 11l8-7 8 7M6 10v10h12V10" />
  </svg>
);

export const CheckIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12l5 5 9-10" />
  </svg>
);

export const PlayIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path className="fill" d="M8 5l11 7-11 7z" />
  </svg>
);

export const SearchIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="10.5" cy="10.5" r="6" />
    <path d="M15.5 15.5L21 21" />
  </svg>
);

export const TargetIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="8" />
    <circle className="fill" cx="12" cy="12" r="2.5" />
  </svg>
);

export const StarIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path className="fill" d="M12 3l2.6 5.6 6 .7-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6L3.4 9.3l6-.7z" />
  </svg>
);

export const WalkIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle className="fill" cx="13" cy="4.5" r="2" />
    <path d="M13 9l-3 4.5 3.5 2.5V21M10 13.5L7 15M13 9l4 3.5M10.5 16L8 21" />
  </svg>
);

export const CameraIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z" />
    <circle cx="12" cy="13" r="3.2" />
  </svg>
);

/** "做一做"：一个举着双手的小人 */
export const ActIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle className="fill" cx="12" cy="5" r="2" />
    <path d="M12 9v6M12 10L7 5M12 10l5-5M12 15l-3.5 6M12 15l3.5 6" />
  </svg>
);

export const BasketIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 10h18l-2 10H5L3 10zM8 10l4-6 4 6" />
  </svg>
);

/** in / on / under 的示意图：一个盒子和一个小球 */
export function PlaceIcon({ place }: { place: 'in' | 'on' | 'under' }) {
  const boxTop = place === 'under' ? 5 : 17;
  const ballY = { in: 27, on: 10, under: 32 }[place];
  return (
    <svg className="place-icon" viewBox="0 0 40 40" aria-hidden="true">
      <rect x="7" y={boxTop} width="26" height="18" rx="3" />
      <circle className="ball" cx="20" cy={ballY} r="6" />
    </svg>
  );
}
