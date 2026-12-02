// Scoring: points, the combo chain, dare bonuses and wave-clear bonuses.
// The rules that pay for risk live here, apart from the world simulation.

import { CRYSTAL, METEOR, WAVE } from './config.js';

export function createScoreKeeper() {
  let score = 0;
  let best = 0;
  let chain = 0;
  let chainTimer = 0;
  let multiplier = 1;
  let pickups = 0;
  let dares = 0;
  let totalEarned = 0;

  try {
    best = Number(window.localStorage.getItem('comet-courier-best') || 0) || 0;
  } catch {
    best = 0;
  }

  function saveBest() {
    try {
      window.localStorage.setItem('comet-courier-best', String(best));
    } catch {
      // Best score is a nicety; the game plays on without storage.
    }
  }

  return {
    get score() {
      return score;
    },
    get best() {
      return best;
    },
    get chain() {
      return chain;
    },
    get multiplier() {
      return multiplier;
    },
    /** 0..1: how much of the combo window is left. */
    get chainFraction() {
      return chain > 0 ? Math.max(0, chainTimer / CRYSTAL.comboWindow) : 0;
    },
    get pickups() {
      return pickups;
    },
    get dares() {
      return dares;
    },
    get totalEarned() {
      return totalEarned;
    },

    /** A crystal was collected: chain it, pay base x multiplier. */
    addPickup() {
      chain += 1;
      chainTimer = CRYSTAL.comboWindow;
      multiplier = Math.min(CRYSTAL.maxMultiplier, 1 + Math.floor((chain - 1) / CRYSTAL.comboStep));
      const points = CRYSTAL.basePoints * multiplier;
      score += points;
      totalEarned += points;
      pickups += 1;
      if (score > best) {
        best = score;
        saveBest();
      }
      return points;
    },

    /** A meteor grazed the ship: risk pays a flat dare bonus. */
    addDare() {
      score += METEOR.darePoints;
      totalEarned += METEOR.darePoints;
      dares += 1;
      if (score > best) {
        best = score;
        saveBest();
      }
      return METEOR.darePoints;
    },

    /** A wave was cleared: a bonus that grows with the wave number. */
    addWaveClear(wave) {
      const points = WAVE.clearBonus(wave);
      score += points;
      totalEarned += points;
      if (score > best) {
        best = score;
        saveBest();
      }
      return points;
    },

    /** Age the combo chain; a lapsed chain resets to one. */
    tick(dt) {
      if (chain > 0) {
        chainTimer -= dt;
        if (chainTimer <= 0) {
          chain = 0;
          multiplier = 1;
        }
      }
    },

    reset() {
      score = 0;
      chain = 0;
      chainTimer = 0;
      multiplier = 1;
      pickups = 0;
      dares = 0;
      totalEarned = 0;
    },
  };
}
