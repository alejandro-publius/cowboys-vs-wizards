// Original Showdown adaptations of the three November 28 recordings.
// Times refer to the recordings that started at 1:09, 1:10 and 1:12 a.m.
export const NEW_SPELL_STUDIES = Object.freeze({
  cage: { label: "Green Pixel Cage", timing: [3900, 2350] },
  swords: { label: "Falling Gold Swords", timing: [3850, 2400] },
  chimes: { label: "Musical Pillars", timing: [3800, 2350] },
  bloom: { label: "Thorn Bloom", timing: [3880, 2400] },
  icegate: { label: "Ice Guillotine", timing: [3950, 2450] },
  banners: { label: "Spectral Banners", timing: [3650, 2200] },
  dragonfire: { label: "Dragon Fire Sweep", timing: [3980, 2450] },
  keeper: { label: "Rune Charge", timing: [4000, 2520] },
  ward: { label: "Gold Shield Shatter", timing: [3580, 2180] },
  wave: { label: "Blue Water Wave", timing: [3650, 2160] },
  faultline: { label: "Ground Fissures", timing: [3750, 2280] },
});

export const SPELL_STUDIES = Object.freeze({
  ...NEW_SPELL_STUDIES,
  clockwork: { label: "Clockwork Rupture", timing: [3650, 2300], reference: [11, 19] },
  scarlet: { label: "Scarlet Crescent", timing: [2900, 1660], reference: [20, 26] },
  astral: { label: "Astral Verdict", timing: [3400, 2150], reference: [27, 34] },
  frost: { label: "Frostbreak", timing: [3250, 1950], reference: [35, 41] },
  tempest: { label: "Tempest Crown", timing: [3500, 2200], reference: [44, 50] },
  void: { label: "Dead Star", timing: [3800, 2500], reference: [51, 58] },
  prism: { label: "Prism Shatter", timing: [3250, 1980], reference: [59, 64] },
  chains: { label: "Hex Chains", timing: [3100, 1850], reference: [65, 68] },
});
