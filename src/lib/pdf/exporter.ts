/**
 * PdfExporter (FR-62, report §4.7.4): HTML → expo-print → file in cache/exports → Android share
 * sheet. Runs on the device only and never sends the file anywhere by itself. The preview is an
 * in-app WebView of the same HTML (PdfPreview), not the system print dialog: some phones ship with
 * the Print service turned off. The previous export is deleted before a new one and on sign-out —
 * not right after sharing, because the receiving app may still be reading the file.
 */
import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { localDate } from '@shared/dates.ts';
import { PAGE } from './templates';

const exportsDir = () => new Directory(Paths.cache, 'exports');

/** Delete every exported file (old exports, sign-out, account deletion). */
/** Delete every exported file (old exports, sign-out, account deletion). */
export function clearExports(): void {
  try {
    const dir = exportsDir();
    if (dir.exists) dir.delete();
  } catch {
    // nothing to clean, or the system already cleared the cache
  }
}

export type ShareResult = 'shared' | 'no_share_app';

/** Creates the PDF and opens the share sheet. Throws if the file could not be created. */
export async function sharePdf(html: string): Promise<ShareResult> {
  clearExports();
  // Take the bytes and write our own file inside this app's cache: the printed file lives outside
  // it, and Expo Go (scoped storage) refused both moving and sharing it on a real phone.
  const printed = await Print.printToFileAsync({ html, ...PAGE, base64: true });
  if (!printed.base64) throw new Error('print returned no data');
  const dir = exportsDir();
  dir.create({ intermediates: true, idempotent: true });
  // no nickname in the file name: it is visible wherever the file is forwarded
  const target = new File(dir, `EmotionBuddy-${localDate()}.pdf`);
  await target.write(printed.base64, { encoding: 'base64' });
  try {
    new File(printed.uri).delete();
  } catch {
    // the system print cache is cleaned by the OS anyway
  }
  if (!(await Sharing.isAvailableAsync())) return 'no_share_app';
  await Sharing.shareAsync(target.uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: 'Gửi tài liệu PDF',
  });
  return 'shared';
}
