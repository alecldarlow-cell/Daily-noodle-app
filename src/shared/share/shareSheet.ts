import { Platform, Share } from 'react-native';

import { appRecorder } from '@/shared/track';

/**
 * What a share records, as the website's pages do (SITE.md › shares; board.html): the tap
 * itself (`share_click` {method, type}, `board_share` {type}, `board_invite` {}), and, where
 * the phone says the message really went, a second event (`share_done`).
 */
export interface ShareLog {
  /** The tap's event. */
  ev: string;
  props: Record<string, unknown>;
  /** The site page this stands for ("reports/….html", "board.html", "stats.html"). */
  path: string;
  /** The event for a share that went through. Left out where the website has none. */
  done?: string;
}

type RecordEvent = (ev: string, props: Record<string, unknown>, path: string) => void;

/**
 * The phone's share sheet with a message, recorded as an anonymous event like the website's
 * (review of 10 Dec 2026: the app's shares and invites were sent but never counted). The tap
 * is recorded at once. `done` follows only on an iPhone that reports the message as shared:
 * Android always answers "shared", even when the sheet is closed with nothing sent (React
 * Native's Share), so there the tap is the only honest count. Never a nickname, email, player
 * id or the message itself. Settles when the sheet opens or fails; never rejects, and
 * recording can't stop the share.
 */
export async function shareSheet(
  message: string,
  log?: ShareLog,
  record: RecordEvent = appRecorder.event,
  os: string = Platform.OS,
): Promise<void> {
  if (log) safe(record, log.ev, log.props, log.path);
  try {
    const r = await Share.share({ message });
    if (log?.done && os === 'ios' && r?.action === Share.sharedAction) {
      safe(record, log.done, log.props, log.path);
    }
  } catch {
    // No share sheet, or it failed to open: nothing more to do or record.
  }
}

function safe(record: RecordEvent, ev: string, props: Record<string, unknown>, path: string) {
  try {
    record(ev, props, path);
  } catch {
    // Recording must never add a failure of its own.
  }
}

/** A finished puzzle's result (the website's finish sheet: share_click / share_done). */
export function resultShare(type: string, path: string): ShareLog {
  return { ev: 'share_click', done: 'share_done', props: { method: 'native', type }, path };
}
