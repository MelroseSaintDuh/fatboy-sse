import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;
const base = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

export const PlayIcon = (p: P) => (<svg {...base} {...p}><path d="M7 4.5v15l12-7.5-12-7.5Z" fill="currentColor" stroke="none" /></svg>);
export const PauseIcon = (p: P) => (<svg {...base} {...p}><rect x="6" y="4" width="4" height="16" fill="currentColor" stroke="none" /><rect x="14" y="4" width="4" height="16" fill="currentColor" stroke="none" /></svg>);
export const PrevIcon = (p: P) => (<svg {...base} {...p}><path d="M19 5v14L9 12l10-7Z" fill="currentColor" stroke="none" /><rect x="4" y="5" width="2.4" height="14" fill="currentColor" stroke="none" /></svg>);
export const NextIcon = (p: P) => (<svg {...base} {...p}><path d="M5 5v14l10-7L5 5Z" fill="currentColor" stroke="none" /><rect x="17.6" y="5" width="2.4" height="14" fill="currentColor" stroke="none" /></svg>);
export const VolumeIcon = (p: P) => (<svg {...base} {...p}><path d="M4 9v6h4l5 4V5L8 9H4Z" /><path d="M16.5 8.5a5 5 0 0 1 0 7" /><path d="M19 6a8.5 8.5 0 0 1 0 12" /></svg>);
export const MuteIcon = (p: P) => (<svg {...base} {...p}><path d="M4 9v6h4l5 4V5L8 9H4Z" /><path d="m17 9 5 6M22 9l-5 6" /></svg>);
export const QueueIcon = (p: P) => (<svg {...base} {...p}><path d="M4 6h11M4 11h11M4 16h7" /><path d="M17 11v7.5" /><circle cx="19" cy="18.5" r="2" /></svg>);
export const ArrowRightIcon = (p: P) => (<svg {...base} {...p}><path d="M4 12h15M13 6l6 6-6 6" /></svg>);
export const ArrowUpRightIcon = (p: P) => (<svg {...base} {...p}><path d="M7 17 17 7M8 7h9v9" /></svg>);
export const SearchIcon = (p: P) => (<svg {...base} {...p}><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>);
export const CloseIcon = (p: P) => (<svg {...base} {...p}><path d="m5 5 14 14M19 5 5 19" /></svg>);
export const CheckIcon = (p: P) => (<svg {...base} {...p}><path d="m4.5 12.5 5 5 10-11" /></svg>);
export const UploadIcon = (p: P) => (<svg {...base} {...p}><path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></svg>);
export const CalendarIcon = (p: P) => (<svg {...base} {...p}><rect x="3.5" y="5" width="17" height="15" rx="0" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>);
export const PinIcon = (p: P) => (<svg {...base} {...p}><path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" /><circle cx="12" cy="10" r="2.5" /></svg>);
export const DownloadIcon = (p: P) => (<svg {...base} {...p}><path d="M12 4v11M7 11l5 5 5-5" /><path d="M4 20h16" /></svg>);
export const MailIcon = (p: P) => (<svg {...base} {...p}><rect x="3" y="5" width="18" height="14" rx="0" /><path d="m3.5 6 8.5 7 8.5-7" /></svg>);
