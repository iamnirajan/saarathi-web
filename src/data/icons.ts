// 24px stroke icons, style matched to the canvas (stroke="currentColor" so color is set by the caller).
// Keep this list small — add an icon only when a new one is actually needed.
export const icons = {
  document: `<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><line x1="9" y1="12" x2="16" y2="12"/><line x1="9" y1="16" x2="14" y2="16"/>`,
  shieldCheck: `<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>`,
  camera: `<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>`,
  boxCheck: `<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4"/><line x1="12" y1="11" x2="12" y2="21"/><path d="M15 14l1.5 1.5 3-3"/>`,
  chat: `<path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z"/>`,
  card: `<rect x="3" y="5" width="18" height="14" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="7" y1="15" x2="11" y2="15"/>`,
  home: `<path d="M4 11.5 12 4l8 7.5"/><path d="M6 10v9h12v-9"/><rect x="10" y="13" width="4" height="6"/>`,
  plane: `<path d="M22 12 3 5l2.5 6L3 17z" transform="rotate(45 12 12)"/><path d="M10.5 15.5 3 21l2-5 5-3"/>`,
  truck: `<rect x="2" y="7" width="12" height="9"/><path d="M14 10h4l4 4v2h-8z"/><circle cx="6" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>`,
  bag: `<path d="M6 8h12l1.2 12H4.8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>`,
  lock: `<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>`,} as const;

export type IconKey = keyof typeof icons;
