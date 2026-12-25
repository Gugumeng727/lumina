const DEFAULT_TEMPLATE = "Running for [DAYS] days [HOURS] h [MINUTES] m [SECONDS] s";

function parseStartTime(value: string): Date | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const dateOnly = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (dateOnly) {
    const date = new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const date = new Date(trimmed.replace(" ", "T"));
  return Number.isNaN(date.getTime()) ? null : date;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function formatDuration(start: Date, template: string): string {
  const diff = Math.max(0, Date.now() - start.getTime());
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;

  return template
    .replace("[DAYS]", String(days))
    .replace("[HOURS]", pad(hours))
    .replace("[MINUTES]", pad(minutes))
    .replace("[SECONDS]", pad(seconds));
}

export function initRunningTime(): void {
  document.querySelectorAll<HTMLElement>("[data-running-time]").forEach((el) => {
    const start = parseStartTime(el.dataset.startDate ?? "");
    const text = el.querySelector<HTMLElement>("[data-running-time-text]");
    const template = el.dataset.template || DEFAULT_TEMPLATE;
    if (!start || !text) return;

    const render = (): void => {
      text.textContent = formatDuration(start, template);
    };

    render();
    el.hidden = false;
    window.setInterval(render, 1000);
  });
}
