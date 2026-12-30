// Share-class labels as the class views group them (marks, holders, firm
// book). Kept apart from marks.js so firm.js can use them without a cycle.

// One spelling per class: filers write "F1" and "F-1", "Series D" and "D".
const classOf = label =>
  String(label || 'Unlabeled')
    .replace(/\b([A-Z]{1,3})-?(\d+)\b/g, '$1-$2')
    .replace(/\s+/g, ' ')
    .trim();

// One class across filers' categories (DATA-QUALITY trap 50). A series round
// is one security whatever category a filer files it under: BlackRock files
// Anthropic "SERIES G" as EC (labeled "Common G") where Fidelity files "SERIES
// G PC PP" as EP ("Preferred G"), both at $589.01; Capital Group's "CL G-1 PFD"
// and NY Life's "Series G-1" (EC) likewise. So a coded class is "Series X"
// unless the filer's own words make it common: an explicit COMMON, or a CLASS
// code with no series or preferred wording on an EC row (Stripe "CL B" stays
// "Common B", never Series B preferred). instrumentKey is unchanged (trap 47).
const PREFERRED_WORDS = /\bPFD\b|\bPREF\b|\bPREFERRED\b|\bCVT\b|\bCVY\b/;
// A class code the filer put in the issuer field when the title has none: T.
// Rowe Price files Canva as title "CANVA COMMON STOCK PP" with issuer "CANVA
// CLASS B COMMON STOCK PP" (0001099263-26-009584), the same Class B others name.
const CODE = /\b(?:SER(?:IES)?|CL(?:ASS)?)\b[.\s]+([A-Z0-9]{1,3}(?:-[A-Z0-9]{1,2})?)\b/;
function fromIssuer(label, issuerName) {
  const u = String(issuerName || '').toUpperCase();
  const m = (label === 'Common' || label === 'Preferred') && u.match(CODE);
  return m ? { label: `${label} ${m[1]}`, title: u } : null;
}

// Rights to later payments after a sale, by the filer's own words: a contingent
// value right, a milestone payment, an escrow or holdback line. They are not
// shares, so they never share a class with them (trap 75): Celestial AI's "CVR
// (MILESTONE 1) 02/03/2029" (0000035402-26-002680) read as "Common". A security
// that only has the word in its name stays what it is: Ferrellgas Escrow LLC
// preferred, "Celonis escrow stock", "common shares in escrow", Chinos
// Intermediate "equity escrow".
const RIGHTS = 'CVR or escrow';
const RIGHT_WORDS = /\bCVRS?\b|\bMILESTONE (?:\d+|PLACEHOLDER)\b|\bCONTINGENT (?:VALUE|DISTRIBUTION)\b/;
const ESCROW_LINE = /\bESCROW\b(?! (?:LLC|STOCK|SHARES?|CORP|INC)\b)/;
const ESCROWED_SHARES = /\b(?:SHARES?|STOCK) IN ESCROW\b|\bEQUITY ESCROW\b/;
function isPaymentRight(title) {
  const t = String(title || '').toUpperCase();
  return RIGHT_WORDS.test(t) || (ESCROW_LINE.test(t) && !ESCROWED_SHARES.test(t));
}

function classOfRow({ instrumentLabel, title, issuerName }) {
  if (!/^(?:Warrant|Indirect|Option)/.test(instrumentLabel || '') && isPaymentRight(title)) return RIGHTS;
  const viaIssuer = fromIssuer(classOf(instrumentLabel), issuerName);
  if (viaIssuer) {
    instrumentLabel = viaIssuer.label;
    title = viaIssuer.title;
  }
  const label = classOf(instrumentLabel);
  const m = label.match(/^(Preferred|Common|Class) ([A-Z0-9]{1,3}(?:-[A-Z0-9]{1,2})?)( \(segregated\))?$/);
  if (!m) return label;
  const [, kind, code, seg = ''] = m;
  const t = String(title || '').toUpperCase();
  const pref = PREFERRED_WORDS.test(t);
  const saysCommon = !pref && /\bCOM(?:MON)?\b/.test(t);
  const classOnly = !pref && /\b(?:CL|CLASS)\b/.test(t) && !/\bSER(?:IES)?\b/.test(t);
  if (kind === 'Common' && (saysCommon || classOnly)) return `Common ${code}${seg}`;
  if (kind === 'Class') return `Class ${code}${seg}`;
  return `Series ${code}${seg}`;
}

// One class's marks at one mark date, one observation per fund (staff review
// F06): a fund with several lots of the class (several rows, or rows a generic
// label such as "Preferred" groups) counts once, at its lots' value over their
// shares. lots: [{ fundKey, value, shares }] with value and shares > 0. Medians
// and spreads are across funds; `severalMarks` counts funds whose own lots
// carry different marks (more than 0.1% apart), which the per-row list shows.
function fundMarks(lots) {
  const by = new Map();
  for (const l of lots) {
    const f =
      by.get(l.fundKey) || by.set(l.fundKey, { fundKey: l.fundKey, value: 0, shares: 0, prices: [] }).get(l.fundKey);
    f.value += l.value;
    f.shares += l.shares;
    f.prices.push(l.value / l.shares);
  }
  return [...by.values()].map(f => ({
    fundKey: f.fundKey,
    price: f.value / f.shares,
    lots: f.prices.length,
    severalMarks: Math.max(...f.prices) > Math.min(...f.prices) * 1.001,
  }));
}

const medianOf = xs => {
  const s = [...xs].sort((a, b) => a - b);
  const h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};

// Two marks within 0.5% are one per-share level (mark leadership's rule, and the
// agreement below).
const LEVEL_TOLERANCE = 0.005;

// How many funds share one mark: the largest group of marks within 0.5% of its
// lowest, and that group's median. A spread is high against low, so one fund can
// make it: Anthropic Series H-1 at 2026-10-31 spread 55.6% with 11 of 14 funds at
// $797.18 (F88). Of groups the same size, the one nearest the median of all.
// funds: [{ fundKey, price }]. With firmsOf, also how many firms advise the group:
// those 11 are all Fidelity's, one firm's mark and not 11 opinions.
function agreement(funds, firmsOf = null) {
  const s = [...funds].sort((a, b) => a.price - b.price);
  const mid = s.length ? medianOf(s.map(f => f.price)) : null;
  let best = { group: [], mark: null, off: Infinity };
  for (let i = 0; i < s.length; i++) {
    const group = s.filter((f, k) => k >= i && f.price <= s[i].price * (1 + LEVEL_TOLERANCE));
    const mark = medianOf(group.map(f => f.price));
    const off = Math.abs(mark - mid);
    if (group.length > best.group.length || (group.length === best.group.length && off < best.off))
      best = { group, mark, off };
  }
  return {
    agreeFunds: best.group.length,
    agreeMark: best.mark,
    ...(firmsOf ? { agreeFirms: new Set(best.group.flatMap(f => firmsOf(f.fundKey).map(x => x.id))).size } : {}),
  };
}

// Median, low, high and fund count of a class at one mark date (fundMarks).
// A fund whose own lots under the label carry different marks (severalMarks)
// is left out of the median, low, high and spread and counted in mixedFunds
// (review 2026-10-18 #5): a generic label can hold two securities, e.g.
// Fidelity's Skyhawk "Common" pools common PP at $53.14 with a CVR at $0.00001
// (0000035402-26-004656, F61), which averaged to $31.21. `funds` counts the
// funds compared; with none left, median, low and high are null.
// severalMarks (= mixedFunds) is kept for older readers.
function markStats(lots, firmsOf = null) {
  const all = fundMarks(lots);
  const funds = all.filter(f => !f.severalMarks);
  const prices = funds.map(f => f.price);
  const mixed = all.length - funds.length;
  return {
    funds: funds.length,
    median: prices.length ? medianOf(prices) : null,
    low: prices.length ? Math.min(...prices) : null,
    high: prices.length ? Math.max(...prices) : null,
    ...agreement(funds, firmsOf),
    mixedFunds: mixed,
    severalMarks: mixed,
  };
}

module.exports = {
  RIGHTS,
  isPaymentRight,
  classOf,
  classOfRow,
  fundMarks,
  markStats,
  medianOf,
  agreement,
  LEVEL_TOLERANCE,
};
