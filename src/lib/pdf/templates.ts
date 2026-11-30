/**
 * PDF templates (FR-62, report §4.7.4): plain HTML strings rendered by expo-print on the device.
 * Pure — no React Native, so they are unit-tested. Rules:
 *  - only approved content; AI-made parts say "AI soạn, phụ huynh đã duyệt";
 *  - the weekly AI summary only when the parent ticked it, labelled as reference only;
 *  - the child appears by nickname only; no email, no account data.
 */
import { addDays, weekStartOf } from '@shared/dates.ts';
import { getIcon } from '@shared/icons.ts';
import type {
  Child,
  Observation,
  Schedule,
  Story,
  Task,
  WeeklySummary,
  WeekStats,
} from '@shared/types.ts';
import { iconSvg } from '@/lib/iconArt';
import { colors as C } from '@/theme/tokens';
import { INTENSITY_VI, PLACE_VI } from '../observations';

export const PAGE = { width: 595, height: 842 } as const; // A4 at 72 ppi

export const esc = (s: string | null | undefined): string =>
  (s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );

/** Icon cell: the drawn SVG inline (emoji only as a fallback for an unknown key). */
export function iconHtml(key: string, size = 40): string {
  const icon = getIcon(key);
  const svg = iconSvg(icon.key, size);
  return svg
    ? `<span class="icon" role="img" aria-label="${esc(icon.vi)}">${svg}</span>`
    : `<span class="icon" style="font-size:${Math.round(size * 0.8)}px;width:${size}px;height:${size}px" aria-label="${esc(icon.vi)}">${icon.glyph}</span>`;
}

const fmtDate = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${Number(d)}/${Number(m)}/${y}`;
};
const fmtTime = (iso: string) =>
  new Date(iso).toLocaleString('vi-VN', {
    weekday: 'short',
    day: 'numeric',
    month: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Ho_Chi_Minh',
  });

const aiNote = (c: { source: string; approved_at: string | null }) =>
  c.source === 'ai'
    ? `<p class="note">AI soạn, phụ huynh đã duyệt${c.approved_at ? ` ngày ${fmtDate(c.approved_at)}` : ''}.</p>`
    : '';

export function scheduleSection(s: Schedule): string {
  const when = s.is_template
    ? 'Lịch mẫu'
    : s.for_date
      ? `Lịch ngày ${fmtDate(s.for_date)}`
      : 'Lịch trình';
  const rows = [...s.items]
    .sort((a, b) => a.position - b.position)
    .map(
      (it, i) =>
        `<tr><td class="n">${i + 1}</td><td class="i">${iconHtml(it.icon_key)}</td><td>${esc(it.label)}${
          it.kind === 'task' ? ' <span class="muted">(việc nhiều bước)</span>' : ''
        }</td><td class="muted">${esc(it.at_time)}</td></tr>`,
    )
    .join('');
  return `<section><h2>${esc(s.title)}</h2><p class="muted">${when} · ${s.items.length} hoạt động</p><table>${rows}</table></section>`;
}

export function taskSection(t: Task): string {
  const steps = [...t.steps]
    .sort((a, b) => a.position - b.position)
    .map(
      (st, i) =>
        `<tr><td class="n">${i + 1}</td><td class="i">${iconHtml(st.icon_key)}</td><td>${esc(st.text)}</td></tr>`,
    )
    .join('');
  return `<section><h2>Việc: ${esc(t.title)}</h2>${aiNote(t)}${
    t.note ? `<p>${esc(t.note)}</p>` : ''
  }<table>${steps}</table></section>`;
}

export function storySection(s: Story): string {
  const pages = [...s.pages]
    .sort((a, b) => a.position - b.position)
    .map(
      (p, i) =>
        `<div class="page">${iconHtml(p.icon_key, 64)}<p><span class="muted">Trang ${i + 1}.</span> ${esc(p.text)}</p></div>`,
    )
    .join('');
  const qs = [...s.questions]
    .sort((a, b) => a.position - b.position)
    .map(
      (q, i) =>
        `<li><p>${i + 1}. ${esc(q.prompt)}</p><ul>${q.options
          .map(
            (o, k) =>
              `<li>${iconHtml(o.icon_key, 28)} ${esc(o.label)}${k === q.correct_index ? ' <strong>(đáp án)</strong>' : ''}</li>`,
          )
          .join('')}</ul></li>`,
    )
    .join('');
  return `<section><h2>Truyện: ${esc(s.title)}</h2>${aiNote(s)}<p class="muted">Tình huống: ${esc(
    s.situation,
  )}${s.place ? ` · ${esc(s.place)}` : ''}</p>${pages}${
    qs ? `<h3>Câu hỏi sau khi đọc</h3><ol class="plain">${qs}</ol>` : ''
  }</section>`;
}

export interface JournalWeek {
  weekStart: string;
  stats: WeekStats | null;
  observations: Observation[];
  /** present only when the parent ticked "kèm tóm tắt AI" */
  summary?: WeeklySummary | null;
}

export function journalSection(weeks: JournalWeek[]): string {
  return weeks
    .map((w) => {
      const range = `${fmtDate(w.weekStart)} – ${fmtDate(addDays(w.weekStart, 6))}`;
      const stats = w.stats
        ? `<p class="stats">${w.stats.schedules_completed_days}/7 ngày xong lịch · ${w.stats.tasks_completed} lần xong việc · ${w.stats.story_reads} lượt đọc truyện · ${w.observations.length} ghi chép</p>`
        : '';
      const obs = [...w.observations]
        .sort((a, b) => a.occurred_at.localeCompare(b.occurred_at))
        .map(
          (o) =>
            `<tr><td class="muted nowrap">${esc(fmtTime(o.occurred_at))}</td><td>${esc(o.what)}${
              o.before_text ? `<br><span class="muted">Trước đó: ${esc(o.before_text)}</span>` : ''
            }${o.after_text ? `<br><span class="muted">Sau đó: ${esc(o.after_text)}</span>` : ''}</td><td class="muted">${[
              o.place ? PLACE_VI[o.place] : null,
              o.intensity ? `mức ${INTENSITY_VI[o.intensity]}` : null,
            ]
              .filter(Boolean)
              .join(' · ')}</td></tr>`,
        )
        .join('');
      return `<section><h2>Nhật ký tuần ${range}</h2>${stats}${
        obs ? `<table>${obs}</table>` : '<p class="muted">Không có ghi chép trong tuần này.</p>'
      }${w.summary ? summaryHtml(w.summary) : ''}</section>`;
    })
    .join('');
}

function summaryHtml(s: WeeklySummary): string {
  return `<div class="ai"><h3>Tóm tắt tuần</h3><p class="note">AI soạn từ ghi chép của phụ huynh · chỉ để tham khảo, không phải đánh giá chuyên môn.</p><p>${esc(
    s.description,
  )}</p>${
    s.patterns.length ? `<ul>${s.patterns.map((p) => `<li>${esc(p.text)}</li>`).join('')}</ul>` : ''
  }${
    s.suggestions.length
      ? `<p><strong>Gợi ý</strong></p><ul>${s.suggestions.map((g) => `<li>${esc(g.text)}</li>`).join('')}</ul>`
      : ''
  }</div>`;
}

export function documentHtml(o: { nickname: string; createdAt: Date; sections: string[] }): string {
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Emotion Buddy</title><style>
@page { margin: 36px; }
body { font-family: 'Noto Sans', Roboto, sans-serif; color: ${C.ink}; font-size: 13px; line-height: 1.5; }
header { border-bottom: 2px solid ${C.primary}; margin-bottom: 16px; padding-bottom: 8px; }
h1 { font-size: 20px; margin: 0; } h2 { font-size: 16px; margin: 0 0 4px; } h3 { font-size: 14px; margin: 12px 0 4px; }
section { page-break-inside: auto; margin-bottom: 24px; }
section + section { page-break-before: always; }
table { border-collapse: collapse; width: 100%; } td { border-bottom: 1px solid ${C.line}; padding: 6px; vertical-align: top; }
td.i { width: 44px; } td.n { width: 20px; color: ${C.muted}; } .nowrap { white-space: nowrap; }
.icon { display: inline-flex; align-items: center; justify-content: center; }
.page { display: flex; gap: 12px; align-items: center; margin: 8px 0; page-break-inside: avoid; }
.muted { color: ${C.muted}; } .note { color: ${C.muted}; font-style: italic; margin: 2px 0 8px; }
.stats { background: ${C.bg}; padding: 6px 8px; border-radius: 6px; }
.ai { border-left: 3px solid ${C.primary}; padding-left: 10px; margin-top: 12px; }
ol.plain { padding-left: 0; list-style: none; } ul { margin: 4px 0; }
footer { color: ${C.muted}; font-size: 11px; margin-top: 24px; }
</style></head><body><header><h1>${esc(o.nickname)}</h1><p class="muted">Tài liệu từ Emotion Buddy · tạo ngày ${o.createdAt.toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</p></header>${o.sections.join(
    '',
  )}<footer>Phụ huynh tạo và chia sẻ tài liệu này. Nội dung không thay thế ý kiến chuyên môn.</footer></body></html>`;
}

/** "File gồm …" line of the ExportSheet. */
export function contentsLine(c: {
  schedules: number;
  tasks: number;
  stories: number;
  journalWeeks: number;
  /** known only after loading; omitted in the sheet before export */
  observations?: number;
  withSummary: boolean;
}): string {
  const extras = [
    c.observations !== undefined && `${c.observations} ghi chép`,
    c.withSummary && 'kèm tóm tắt AI',
  ].filter(Boolean);
  const parts = [
    c.schedules && `${c.schedules} lịch trình`,
    c.tasks && `${c.tasks} việc`,
    c.stories && `${c.stories} truyện`,
    c.journalWeeks &&
      `nhật ký ${c.journalWeeks} tuần${extras.length ? ` (${extras.join(', ')})` : ''}`,
  ].filter(Boolean);
  return parts.length ? `File gồm: ${parts.join(', ')}.` : 'Chọn ít nhất một nội dung để xuất.';
}

export interface ExportSelection {
  schedules: Schedule[];
  tasks: Task[];
  stories: Story[];
  /** 0 = no journal; otherwise the current week and the N-1 before it */
  journalWeeks: number;
  withSummary: boolean;
}

export function journalWeekStarts(n: number, now: Date = new Date()): string[] {
  const cur = weekStartOf(now);
  return Array.from({ length: n }, (_, i) => addDays(cur, -7 * (n - 1 - i)));
}

/** Drafts never leave the app: only approved tasks and stories are rendered. */
export function renderExport(child: Child, sel: ExportSelection, journal: JournalWeek[]): string {
  const sections = [
    ...sel.schedules.map(scheduleSection),
    ...sel.tasks.filter((t) => t.status === 'approved').map(taskSection),
    ...sel.stories.filter((s) => s.status === 'approved').map(storySection),
    ...(journal.length ? [journalSection(journal)] : []),
  ];
  return documentHtml({ nickname: child.nickname, createdAt: new Date(), sections });
}
