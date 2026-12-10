import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };

function stroke(d: string | string[], defaults: { w?: number } = {}) {
  const paths = Array.isArray(d) ? d : [d];
  return function Icon({ size = 16, strokeWidth = defaults.w ?? 2, ...rest }: P) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        {...rest}
      >
        {paths.map((p) => (
          <path key={p} d={p} />
        ))}
      </svg>
    );
  };
}

export const IconDoc = stroke(["M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z", "M14 3v5h5"]);
export const IconDocLines = stroke(["M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z", "M14 3v5h5M9 13h6M9 17h4"]);
export const IconDocPlus = stroke(["M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z", "M14 3v5h5M12 12v6M9 15h6"]);
export const IconChat = stroke("M21 12a8 8 0 0 1-12 7l-5 1 1-4a8 8 0 1 1 16-4z");
export const IconPlus = stroke("M12 5v14M5 12h14");
export const IconSearch = stroke(["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z", "M20 20l-3.5-3.5"]);
export const IconChevronLeft = stroke("M15 6l-6 6 6 6");
export const IconChevronRight = stroke("M9 6l6 6-6 6");
export const IconArrowRight = stroke("M5 12h14M13 6l6 6-6 6");
export const IconArrowUp = stroke("M12 19V5M5 12l7-7 7 7");
export const IconX = stroke("M6 6l12 12M18 6L6 18");
export const IconCheck = stroke("M5 12l5 5L20 7");
export const IconEye = stroke(["M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"]);
export const IconEyeOff = stroke(["M3 3l18 18", "M10.6 6.1A10 10 0 0 1 12 6c6.4 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6", "M9.9 9.9a3 3 0 0 0 4.2 4.2"]);
export const IconUpload = stroke("M12 16V4M6 10l6-6 6 6M4 20h16");
export const IconFolder = stroke("M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z");
export const IconSparkle = stroke("M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z");
export const IconThumbUp = stroke("M7 10v11H4V10zM7 10l4-7a2 2 0 0 1 2 2v4h6a2 2 0 0 1 2 2.3l-1.4 8A2 2 0 0 1 17.6 21H7");
export const IconThumbDown = stroke("M17 14V3h3v11zM17 14l-4 7a2 2 0 0 1-2-2v-4H5a2 2 0 0 1-2-2.3l1.4-8A2 2 0 0 1 6.4 3H17");
export const IconCopy = stroke(["M11 9h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z", "M5 15V5a2 2 0 0 1 2-2h10"]);
export const IconRefresh = stroke(["M3 12a9 9 0 1 0 3-6.7L3 8", "M3 3v5h5"]);
export const IconPaperclip = stroke("M21 11l-8.6 8.6a5 5 0 0 1-7-7L14 4a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4L16 7");
export const IconMail = stroke(["M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z", "M3 7l9 6 9-6"]);
export const IconKey = stroke(["M8 19a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M11 12l9-9M17 6l3 3M15 8l2 2"]);
export const IconSend = stroke("M22 2L11 13M22 2l-7 20-4-9-9-4z");
export const IconClock = stroke(["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M12 7v5l3 2"]);
export const IconLogout = stroke("M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10");
export const IconLock = stroke(["M6 11h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z", "M8 11V7a4 4 0 0 1 8 0v4"]);
export const IconShare = stroke(["M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"]);
export const IconTrash = stroke("M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3");
export const IconExpand = stroke("M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7");
export const IconUser = stroke(["M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M4 21a8 8 0 0 1 16 0"]);
export const IconBell = stroke("M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4");
export const IconShield = stroke("M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z");
export const IconLanguage = stroke("M4 5h10M9 3v2M6 5c1 4 4 7 8 8M12 5c-1 4-4 7-7 8M14 21l4-9 4 9M15.5 18h5");
export const IconHelp = stroke(["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h0"]);
export const IconCamera = stroke(["M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z", "M12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"]);
export const IconDrive = stroke("M8 3h8l6 11-4 7H6l-4-7zM8 3l8 14M16 3L6 21");
export const IconAlert = stroke("M12 8v5M12 17h0");
export const IconMonitor = stroke("M3 5h18v11H3zM8 20h8M12 16v4");
export const IconPhone = stroke("M7 2h10v20H7zM11 18h2");
export const IconPencil = stroke("M4 20h4L19 9l-4-4L4 16zM14 6l4 4");
export const IconMove = stroke("M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM10 13h6M13 10l3 3-3 3");
export const IconMenu = stroke("M4 6h16M4 12h16M4 18h16");
export const IconPanelRight = stroke(["M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z", "M15 4v16"]);
export const IconFiles = stroke(["M15 2H9a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V7z", "M15 2v5h5", "M4 7v13a2 2 0 0 0 2 2h9"]);
export const IconGoogle = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2-1.9 3.2-4.7 3.2-8z" />
    <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z" />
    <path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.4V7H2.1a11 11 0 0 0 0 10z" />
    <path fill="#EA4335" d="M12 5.4c1.6 0 3 .6 4.2 1.6l3.1-3.1A11 11 0 0 0 2.1 7l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z" />
  </svg>
);
export const IconDots = ({ size = 16, vertical = false }: { size?: number; vertical?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    {(vertical ? [[12, 5], [12, 12], [12, 19]] : [[5, 12], [12, 12], [19, 12]]).map(([x, y]) => (
      <circle key={`${x}${y}`} cx={x} cy={y} r="1.8" />
    ))}
  </svg>
);
