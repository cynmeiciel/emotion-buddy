/**
 * PdfExporter (FR-62, report §4.7.4): HTML → expo-print → file in cache/exports → Android share
 * sheet. Runs on the device only; never sends the file anywhere by itself. The previous export is
 * deleted before a new one and on sign-out — not right after sharing, because the receiving app may
 * still be reading the file when the share sheet closes.
 */
import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { localDate } from '@shared/dates.ts';
import { PAGE } from './templates';

const exportsDir = () => new Directory(Paths.cache, 'exports');

/** Delete every exported file (old exports, sign-out, account deletion). */
export function clearExports(): void {
  try {
    const dir = exportsDir();
    if (dir.exists) dir.delete();
  } catch {
    // nothing to clean, or the system already cleared the cache
  }
}

/** Opens the system print preview, so the parent can check the content before sharing. */
export async function previewPdf(html: string): Promise<void> {
  await Print.printAsync({ html, ...PAGE });
}

export type ShareResult = 'shared' | 'no_share_app';

/** Creates the PDF and opens the share sheet. Throws if the file could not be created. */
export async function sharePdf(html: string): Promise<ShareResult> {
  clearExports();
  const { uri } = await Print.printToFileAsync({ html, ...PAGE });
  const dir = exportsDir();
  dir.create({ intermediates: true });
  // no nickname in the file name: it is visible wherever the file is forwarded
  const target = new File(dir, `EmotionBuddy-${localDate()}.pdf`);
  await new File(uri).move(target);
  if (!(await Sharing.isAvailableAsync())) return 'no_share_app';
  await Sharing.shareAsync(target.uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: 'Gửi tài liệu PDF',
  });
  return 'shared';
}
