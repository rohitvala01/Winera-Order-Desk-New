"use client";

export default function Icon({ name, size = 20, className = "" }) {
  const renderPaths = () => {
    switch (name) {
      case "softplay":
        return (
          <>
            <path d="M3 21V9l4-3 4 3v12" />
            <path d="M11 12c4 0 5 3 6 6l1 3" />
            <path d="M7 21v-5" />
          </>
        );
      case "arcade":
        return (
          <>
            <rect x="4" y="13" width="16" height="7" rx="2" />
            <path d="M12 13V7" />
            <circle cx="12" cy="5" r="2" />
            <circle cx="16.5" cy="16.5" r="1" />
          </>
        );
      case "vr":
        return (
          <>
            <path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-3.5l-2-2.5h-3l-2 2.5H5a2 2 0 0 1-2-2z" />
            <circle cx="8" cy="12" r="1.5" />
            <circle cx="16" cy="12" r="1.5" />
          </>
        );
      case "trampoline":
        return (
          <>
            <ellipse cx="12" cy="9" rx="9" ry="3" />
            <path d="M5 11l-1 8M19 11l1 8M12 12v7" />
          </>
        );
      case "bowling":
        return (
          <>
            <path d="M10 3h4c0 3-1 4-1 5 0 1 3 3 3 7 0 3-2 6-4 6s-4-3-4-6c0-4 3-6 3-7 0-1-1-2-1-5z" />
            <path d="M10.5 9h3" />
          </>
        );
      case "bumper":
        return (
          <>
            <path d="M5 15l1.5-5h11L19 15" />
            <rect x="3" y="15" width="18" height="4" rx="2" />
            <circle cx="7.5" cy="19" r="1.5" />
            <circle cx="16.5" cy="19" r="1.5" />
            <path d="M12 10V5" />
          </>
        );
      case "lasertag":
        return (
          <>
            <circle cx="12" cy="12" r="8" />
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
          </>
        );
      case "ar":
        return (
          <>
            <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" />
            <path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" />
          </>
        );
      case "cricket":
        return (
          <>
            <path d="M14 4l6 6-9 9-3-3z" />
            <path d="M8 16l-4 4" />
            <circle cx="18" cy="18" r="2" />
          </>
        );
      case "hypergrid":
        return (
          <>
            <rect x="4" y="4" width="16" height="16" rx="2" />
            <path d="M4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16" />
          </>
        );
      case "grid":
        return (
          <>
            <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
            <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
            <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
            <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
          </>
        );
      case "chart":
        return <path d="M4 20V11M10 20V5M16 20v-6M21 20H3" />;
      case "doc":
        return (
          <>
            <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
            <path d="M14 3v6h6M8 13h8M8 17h5" />
          </>
        );
      case "bell":
        return (
          <>
            <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.7 21a2 2 0 0 1-3.4 0" />
          </>
        );
      case "search":
        return (
          <>
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4.3-4.3" />
          </>
        );
      case "target":
        return (
          <>
            <circle cx="12" cy="12" r="8" />
            <circle cx="12" cy="12" r="3" />
          </>
        );
      case "clock":
        return (
          <>
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l2.5 2.5M5 3L2 6M19 3l3 3" />
          </>
        );
      case "list":
        return (
          <>
            <path d="M9 6h12M9 12h12M9 18h12" />
            <circle cx="4.5" cy="6" r="1" />
            <circle cx="4.5" cy="12" r="1" />
            <circle cx="4.5" cy="18" r="1" />
          </>
        );
      case "sliders":
        return (
          <>
            <path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1" />
            <circle cx="15" cy="6" r="2" />
            <circle cx="9" cy="12" r="2" />
            <circle cx="17" cy="18" r="2" />
          </>
        );
      case "plus":
        return <path d="M12 5v14M5 12h14" />;
      case "cross":
        return <path d="M18 6L6 18M6 6l12 12" />;
      case "check":
        return <path d="M20 6L9 17l-5-5" />;
      default:
        return (
          <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />
        );
    }
  };

  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {renderPaths()}
    </svg>
  );
}
