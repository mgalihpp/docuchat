import { ICON } from "./data";

type SvgProps = { d: string; size?: number; stroke?: string; sw?: number; className?: string };

export function Icon({ d, size = 18, stroke = "currentColor", sw = 2, className }: SvgProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={stroke}
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={d} />
    </svg>
  );
}

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <span className="flex items-center gap-[9px] text-lg font-bold tracking-[-0.3px]">
      <span
        className="grid place-items-center rounded-[7px] border-2 border-black"
        style={{ width: size, height: size }}
      >
        <Icon d={ICON.doc} size={Math.round(size / 2)} stroke="#000" sw={2.6} />
      </span>
      DocuChat
    </span>
  );
}

export function Cite({ n }: { n: number }) {
  return <span className="cite">{n}</span>;
}

export function FileBadge({ k, bg, color, className = "" }: { k: string; bg: string; color: string; className?: string }) {
  return (
    <span
      className={`grid place-items-center rounded-md font-bold ${className}`}
      style={{ background: bg, color }}
    >
      {k}
    </span>
  );
}

export function Check() {
  return <Icon d="M20 6L9 17l-5-5" size={18} />;
}
