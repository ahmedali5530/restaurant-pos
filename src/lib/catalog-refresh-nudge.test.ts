import { beforeEach, describe, expect, it } from 'bun:test';
import {
  deferCatalogRefreshNudge,
  evaluateCatalogRefreshNudge,
  getCatalogRefreshNudgeState,
  markCatalogRefreshApplied,
  markCatalogRefreshInitiator,
  observeCatalogRefreshNudge,
  resetCatalogRefreshNudgeForTests,
} from './catalog-refresh-nudge.ts';

describe('evaluateCatalogRefreshNudge', () => {
  it('records the first observed version without prompting', () => {
    expect(evaluateCatalogRefreshNudge({
      remoteVersion: 4,
      appliedVersion: null,
      deferredVersion: 0,
    })).toEqual({
      firstSeen: true,
      pending: false,
      shouldPrompt: false,
      nextApplied: 4,
    });
  });

  it('marks pending and prompts when the remote version advances', () => {
    expect(evaluateCatalogRefreshNudge({
      remoteVersion: 5,
      appliedVersion: 4,
      deferredVersion: 0,
    })).toEqual({
      firstSeen: false,
      pending: true,
      shouldPrompt: true,
      nextApplied: 4,
    });
  });

  it('keeps pending without prompting after Later for the same version', () => {
    expect(evaluateCatalogRefreshNudge({
      remoteVersion: 5,
      appliedVersion: 4,
      deferredVersion: 5,
    })).toEqual({
      firstSeen: false,
      pending: true,
      shouldPrompt: false,
      nextApplied: 4,
    });
  });

  it('prompts again when a newer version arrives after Later', () => {
    expect(evaluateCatalogRefreshNudge({
      remoteVersion: 6,
      appliedVersion: 4,
      deferredVersion: 5,
    }).shouldPrompt).toBe(true);
  });
});

describe('catalog refresh nudge state', () => {
  beforeEach(() => {
    resetCatalogRefreshNudgeForTests();
  });

  it('skips prompt on first observation', () => {
    observeCatalogRefreshNudge(3);
    expect(getCatalogRefreshNudgeState()).toMatchObject({
      pending: false,
      promptOpen: false,
      appliedVersion: 3,
    });
  });

  it('opens the prompt when a newer version arrives', () => {
    observeCatalogRefreshNudge(3);
    observeCatalogRefreshNudge(4);
    expect(getCatalogRefreshNudgeState()).toMatchObject({
      pending: true,
      promptOpen: true,
      remoteVersion: 4,
    });
  });

  it('keeps the indicator after Later', () => {
    observeCatalogRefreshNudge(3);
    observeCatalogRefreshNudge(4);
    deferCatalogRefreshNudge();
    expect(getCatalogRefreshNudgeState()).toMatchObject({
      pending: true,
      promptOpen: false,
      deferredVersion: 4,
    });
  });

  it('clears pending after apply', () => {
    observeCatalogRefreshNudge(3);
    observeCatalogRefreshNudge(4);
    markCatalogRefreshApplied(4);
    expect(getCatalogRefreshNudgeState()).toMatchObject({
      pending: false,
      promptOpen: false,
      appliedVersion: 4,
    });
  });

  it('does not prompt the initiating till', () => {
    observeCatalogRefreshNudge(3);
    markCatalogRefreshInitiator(4);
    observeCatalogRefreshNudge(4);
    expect(getCatalogRefreshNudgeState()).toMatchObject({
      pending: false,
      promptOpen: false,
      appliedVersion: 4,
    });
  });
});
