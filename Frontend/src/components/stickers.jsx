// Small hand-drawn sticker icons for marking chats — kept simple and flat to
// match the site's sage/warm-neutral aesthetic (no external image assets).

export const STICKERS = [
  {
    id: "leaf",
    label: "Leaf",
    render: (size = 20) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="12" fill="#E9EEE8" />
        <path
          d="M8 16c-1.5-4.5 1-8.5 8-9-0.5 7-4.5 9.5-8 9Z"
          fill="#7A8D76"
        />
        <path d="M8.5 15.5 15.5 7.5" stroke="#5F6F5B" strokeWidth="1" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "spark",
    label: "Spark",
    render: (size = 20) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="12" fill="#F7F5F0" />
        <path
          d="M12 5c.6 3 2 4.4 5 5-3 .6-4.4 2-5 5-.6-3-2-4.4-5-5 3-.6 4.4-2 5-5Z"
          fill="#7A8D76"
        />
      </svg>
    ),
  },
  {
    id: "heart",
    label: "Heart",
    render: (size = 20) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="12" fill="#F3E6E1" />
        <path
          d="M12 17.5 7.6 13.2c-1.5-1.5-1.5-3.7 0-5.1 1.4-1.4 3.5-1.3 4.7.2.2.2.5.2.7 0 1.2-1.5 3.3-1.6 4.7-.2 1.5 1.4 1.5 3.6 0 5.1L12 17.5Z"
          fill="#C97B63"
        />
      </svg>
    ),
  },
  {
    id: "moon",
    label: "Moon",
    render: (size = 20) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="12" fill="#E7EBF0" />
        <path
          d="M15.5 6.5a6.5 6.5 0 1 0 2 11.6 7.8 7.8 0 0 1-2-11.6Z"
          fill="#6E7F94"
        />
      </svg>
    ),
  },
  {
    id: "flower",
    label: "Flower",
    render: (size = 20) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="12" fill="#F1E7EF" />
        <g fill="#A97CA5">
          <circle cx="12" cy="7.5" r="2.6" />
          <circle cx="16.5" cy="12" r="2.6" />
          <circle cx="12" cy="16.5" r="2.6" />
          <circle cx="7.5" cy="12" r="2.6" />
        </g>
        <circle cx="12" cy="12" r="2.1" fill="#7A5A76" />
      </svg>
    ),
  },
  {
    id: "sun",
    label: "Sun",
    render: (size = 20) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="12" fill="#F6EFDE" />
        <circle cx="12" cy="12" r="4.3" fill="#D6A24A" />
        <g stroke="#D6A24A" strokeWidth="1.4" strokeLinecap="round">
          <path d="M12 4.2v1.8" />
          <path d="M12 18v1.8" />
          <path d="M4.2 12h1.8" />
          <path d="M18 12h1.8" />
          <path d="M6.7 6.7l1.3 1.3" />
          <path d="M16 16l1.3 1.3" />
          <path d="M17.3 6.7 16 8" />
          <path d="M8 16l-1.3 1.3" />
        </g>
      </svg>
    ),
  },
];

export const stickerById = (id) => STICKERS.find((s) => s.id === id) || null;
