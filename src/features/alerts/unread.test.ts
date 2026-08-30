// The bell wears a number, so it has to mean "there is something new". These
// pin the two halves apart: reading clears the bell; only spraying clears the
// home screen's risk banner.

import { describe, expect, it } from 'vitest';

import { unreadCount, type FarmAlertItem } from './farmAlerts';

function risk(id: string, treated = false): FarmAlertItem {
  return { id, kind: 'risk', crop: 'cocoa', disease: 'black_pod', riskLevel: 'high', messageKey: 'm', treated };
}

describe('unreadCount', () => {
  it('counts every alert before any of them has been looked at', () => {
    expect(unreadCount([risk('a'), risk('b')], [])).toBe(2);
  });

  it('drops to zero once the list has been read', () => {
    const alerts = [risk('a'), risk('b')];
    expect(unreadCount(alerts, alerts.map((a) => a.id))).toBe(0);
  });

  it('counts an alert that arrives after the last read', () => {
    expect(unreadCount([risk('a'), risk('b')], ['a'])).toBe(1);
  });

  it('never counts one already acted on, read or not', () => {
    expect(unreadCount([risk('a', true)], [])).toBe(0);
  });

  it('ignores remembered ids for alerts that no longer exist', () => {
    expect(unreadCount([risk('a')], ['a', 'gone', 'also-gone'])).toBe(0);
  });

  it('treats an undefined list as nothing to report', () => {
    expect(unreadCount(undefined, [])).toBe(0);
  });
});
