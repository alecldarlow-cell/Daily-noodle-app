/*
 * What the board's parts share: the records context, the share sheet, the invite and the sync
 * switch.
 */
import { createContext } from 'react';

import { BUILD_ENV } from '@/shared/env';
import { shareSheet } from '@/shared/share';

import { inviteLink, inviteText } from '../hooks/boardText';

import type { Records } from '../types';

/** Sign-in sync is in this build: then joining points to it, for playing on another phone. */
export const syncOn = (): boolean => BUILD_ENV.EXPO_PUBLIC_SYNC === '1';

/**
 * The league's records, read alongside every view as the site does (loadRecords): for
 * "🏆 New league record" on a row, the record line under a
 * day's board, and a name's card on a tap. Absent until they load, or if they can't.
 */
export const RecordsCtx = createContext<{ recs?: Records; open?: (nick: string) => void }>({});

/** The board's page on the site, which the app's league events stand for. */
const BOARD = 'board.html';

/**
 * A board in the share sheet, counted as board.html counts it: board_share {type}, the
 * puzzle type or 'all' for All puzzles. Never the league, a nickname or the message.
 */
export const share = (message: string, type: string) =>
  shareSheet(message, { ev: 'board_share', props: { type }, path: BOARD });

/**
 * The league's invite in the share sheet: one message wherever it's offered (the league
 * menu's "Invite people", the new league's card and the board's Invite, #287), counted as
 * board.html counts it: board_invite {}.
 */
export const invite = (league: { name: string; code: string }) =>
  shareSheet(`${inviteText(league.name)}\n${inviteLink(league.code)}`, {
    ev: 'board_invite',
    props: {},
    path: BOARD,
  });
