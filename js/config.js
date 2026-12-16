window.CFG = {
  // hash (cyrb53) du mot de passe normalisé, pas de clair dans le code
  passHash: 6920844706206200,
  storageKey: 'manon-courses-v1',
  totalTickets: 10,
  cooldownMs: 48 * 3600 * 1000,
  scratchThreshold: 0.5,
  bonusMin: 0.10,
  bonusMax: 0.35,
  maxBonus: 4,
  wheelSlices: 20,
  dev: /[?&]dev(=|&|$)/.test(location.search),
  colors: ['#22577a', '#38a3a5', '#57cc99', '#80ed99', '#c7f9cc'],
  abricot: '#ffb04a'
};
