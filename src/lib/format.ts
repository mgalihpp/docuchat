const DAY = 24 * 60 * 60 * 1000;

/** "Baru saja", "2 jam lalu", "Kemarin", "3 Des". */
export function relativeTime(d: Date | string, now = new Date()) {
  const date = new Date(d);
  const diff = now.getTime() - date.getTime();
  if (diff < 60_000) return "Baru saja";
  if (diff < 60 * 60_000) return `${Math.floor(diff / 60_000)} menit lalu`;
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (date.getTime() >= startToday) return `${Math.floor(diff / (60 * 60_000))} jam lalu`;
  if (date.getTime() >= startToday - DAY) return "Kemarin";
  if (date.getTime() >= startToday - 6 * DAY) return `${Math.ceil((startToday - date.getTime()) / DAY)} hari lalu`;
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
}

export function dayGroup(d: Date | string, now = new Date()) {
  const t = new Date(d).getTime();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (t >= startToday) return "Hari ini";
  if (t >= startToday - 6 * DAY) return "Minggu ini";
  if (t >= startToday - 29 * DAY) return "Bulan ini";
  return "Lebih lama";
}
