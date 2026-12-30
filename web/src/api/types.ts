// Response shapes of the warehouse API (lib/api/warehouse.js). They mirror the
// services' output; only the fields the UI reads are typed. Every answer
// carries source and refreshId; every value row carries its fund's mark date
// and accession (DATA-QUALITY display rules).

export interface Envelope {
  source: string;
  /** The published warehouse generation the answer was read from (ADR 0009). */
  refreshId: number;
  /** Cross-company answers: how history is read (today's curation and advisers, F14). */
  basis?: {
    generation: number | null;
    curationRev: string | null;
    curationDigest: string | null;
    companies: string;
    firms: string;
  };
}

export interface Freshness extends Envelope {
  /** The server is warming a newer generation and will switch to it shortly (P9). */
  switching?: boolean;
  refreshedAt: string | null;
  newestFilingDate: string | null;
  /** The default as-of date: the newest report date in the warehouse (any fund, private holdings or not). */
  newestReportDate: string | null;
  /** The newest mark date of any private holding in force at newestReportDate; what "newest mark" means on screen. */
  newestPrivateMark?: string | null;
  latestBulkQuarter: string | null;
  /** The published generation (ADR 0009); null on a warehouse from before generations. */
  generation?: {
    id: number;
    publishedAt: string;
    status: string;
    curationRev: string | null;
    /** sha256 of the exact data/review files the generation reflects (curation_snapshot) */
    curationDigest: string | null;
    codeRev: string | null;
  } | null;
  /** The last warehouse job, apart from the data version. */
  job?: {
    kind: string;
    /** running, ok, partial, failed, or interrupted (its process ended mid-run) */
    status: string;
    startedAt: string;
    finishedAt: string | null;
    error: string | null;
    /** published, with warnings (validation, post-commit cleanup) */
    warning?: string | null;
  } | null;
}

/** What a reviewed company is (migration 0022): an operating company, or a fund interest, CLO or insurance vehicle. */
export type CompanyCategory = 'company' | 'fund' | 'clo' | 'insurance';

/** A company's sector, industry and themes (ADR 0010): reviewed decisions, not filed facts. */
export interface Classification {
  sector: { code: string; name: string } | null;
  industry: { code: string; name: string } | null;
  themes: { code: string; name: string }[];
  confidence: 'high' | 'medium' | 'low' | 'unclear';
  taxonomyVersion: string;
}

export interface Company {
  id: number;
  name: string;
  status: 'private' | 'public';
  category: CompanyCategory;
  public_since: string | null;
  tracked: boolean;
  classification?: Classification | null;
}

export interface CompanyStats {
  current_funds: number;
  current_value_usd: number;
  as_of: string | null;
  funds_ever: number;
  first_mark_date: string | null;
  last_mark_date: string | null;
}

export interface SearchHit {
  /** 'unreviewed' = an unreviewed name (opened by key). */
  type: 'company' | 'unreviewed';
  id?: number;
  key?: string;
  name: string;
  status?: string;
  tracked?: boolean;
  reviewed?: boolean;
  category?: string;
  evidence?: {
    currentFunds: number;
    currentValueUsd: number;
    asOf: string | null;
    fundsEver: number;
    firstMarkDate: string | null;
    lastMarkDate: string | null;
  };
  match: { how: string; via: string; text: string };
  strong?: boolean;
}

/** /api/search?kinds=…: one ranked list (P6b W1); the server's order is the ranking. */
export type UnifiedHit =
  | SearchHit
  | {
      type: 'sector';
      level: 'sector' | 'industry' | 'theme';
      code: string;
      name: string;
      sector?: string;
      companies: number;
      strong: boolean;
    }
  | {
      type: 'firm';
      id: number;
      name: string;
      strong: boolean;
      evidence: { fundsManaged: number; fundsHolding: number; companies: number; value: number };
    }
  | { type: 'fund'; fundKey: string; name: string; strong: boolean; fund: FundInfo }
  | {
      type: 'class';
      companyId: number;
      company: string;
      classLabel: string;
      name: string;
      strong: boolean;
      evidence: { currentFunds: number; currentValueUsd: number; asOf: string | null };
    };

export interface FundRef {
  fundKey: string;
  cik: string;
  seriesId?: string | null;
  registrant: string;
  seriesName: string | null;
  fundLabel?: string;
}

/**
 * A position's cost basis (P15, ADR 0011): reported by the fund in its N-CSR / N-CSRS
 * cost table, admitted only when it validates completely (lib/services/cost.js).
 * `carried`: the cost is from an earlier filing of the same fund and class, held with the
 * same shares and no split since.
 */
export interface Cost {
  usd: number;
  shares: number;
  /** Cost / shares, for a single-date lot only (a date range blends lots). */
  perShare: number | null;
  acquiredFirst: string;
  acquiredLast: string;
  singleLot: boolean;
  /** The report date of the N-CSR (and N-PORT) the cost comes from. */
  asOf: string;
  carried: boolean;
  valueToCost: number | null;
  ncsrAccession: string;
  nportAccession: string;
}

/** A total's cost: only when every position under it has one. */
export interface CostTotal {
  usd: number;
  valueToCost: number | null;
  positions: number;
}

/** Single-date lots of one class bought on one date at 2+ firms, within 0.5% (ADR 0011). */
export interface RoundPrice {
  classLabel: string;
  acquiredOn: string;
  price: number;
  firms: number;
  funds: number;
  asOf: string;
  evidence: { fundKey: string; firmId: number; ncsrAccession: string; reportDate: string; costPerShare: number }[];
}

export interface Position {
  rowKey: string;
  issuerName: string;
  title: string;
  instrumentKey: string;
  balance: number | null;
  unit: string | null;
  valueUsd: number;
  pricePerShare: number | null;
  pricePerUnit: number | null;
  assetCat: string | null;
  instrumentType: string;
  instrumentLabel: string;
  /** The class the class views group by (instrumentLabel with "F1" = "F-1"). */
  classLabel: string;
  fvLevel: string | null;
  viaSpv: boolean;
  /** How the fund holds it: directly, through a named SPV, or as a fund interest the filer files as one. */
  kind: 'direct' | 'spv' | 'fund';
  /** Percent of the fund's net assets as filed (N-PORT pctVal): 0.83 means 0.83%. */
  pctNav: number | null;
  cost?: Cost;
}

export interface FirmRef {
  id: number;
  name: string;
}

export interface Holding extends FundRef {
  markDate: string;
  filingDate: string;
  accession: string;
  form: string;
  source: string;
  lastHeldDate?: string;
  lastHeldAccession?: string;
  value?: number;
  positions?: Position[];
  indirect?: boolean;
  label: string | null;
  /** The fund's advising firms (current N-CEN adviser). */
  firms?: FirmRef[];
  cost?: CostTotal;
}

export interface Exposure extends Envelope {
  company: Company;
  date: string;
  knownAsOf: string | null;
  funds: number;
  total: number;
  holdings: Holding[];
  zeroValue: Holding[];
  exited: Holding[];
  inactive: Holding[];
  disclosedExposure: {
    fundKey: string;
    registrant: string | null;
    seriesName: string | null;
    markDate: string;
    accession: string;
    basis: string;
  }[];
}

export interface TrendPoint {
  date: string;
  funds: number;
  total: number;
  entered: number;
  left: number;
  zeroValue: number;
}

export interface Leg {
  instrumentKey: string;
  instrument: string;
  title: string;
  unit: string | null;
  viaSpv: boolean;
  prevBalance: number | null;
  balance: number | null;
  prevValue: number;
  value: number;
  prevPrice: number | null;
  price: number | null;
  perShare: boolean;
  split: number | null;
  priceChangePct?: number | null;
  balanceChange?: number | null;
  change: string;
  /** The filer's previous instrument id when it re-keyed the same holding (activity.rekeyed). */
  rekeyedFrom?: string;
  /** One class held under several filer ids, merged into this leg (trap 52). */
  mergedKeys?: string[];
  /** value - prevValue = positionEffect + markEffect + otherEffect (lib/analytics/activity.js leg()). */
  positionEffect: number;
  markEffect: number;
  otherEffect: number;
}

export interface ChangeEvent extends FundRef {
  companyId?: number;
  company?: string;
  tracked?: boolean;
  type: string;
  label: string;
  markDate: string;
  filingDate: string;
  accession: string;
  prevMarkDate: string | null;
  prevAccession: string | null;
  value: number;
  prevValue: number;
  valueChange: number;
  /** Shares changed, at the prior mark. */
  positionEffect: number;
  /** The new mark on the shares now held. */
  markEffect: number;
  /** Rows with no share count: the value changed, not split. */
  otherEffect: number;
  markChangePct: number | null;
  instruments: Leg[];
  firms?: FirmRef[];
}

export interface Activity extends Envelope {
  company: Company;
  events: ChangeEvent[];
  byMonth: {
    month: string;
    new: number;
    added: number;
    reduced: number;
    mixed: number;
    exited: number;
    zeroed: number;
    markUps: number;
    markDowns: number;
  }[];
}

export interface ClassMark {
  fundKey: string;
  fund: string;
  firm: string | null;
  firms: { id: number; name: string }[];
  cik: string;
  markDate: string;
  accession: string;
  balance: number | null;
  unit: string | null;
  pricePerShare: number | null;
  pricePerUnit: number | null;
  value: number;
  viaSpv: boolean;
  vsFilingLowPct: number | null;
}

export interface ClassesAsOf extends Envelope {
  company: Company;
  date: string;
  classes: {
    instrument: string;
    value: number;
    funds: number;
    byMarkDate: {
      markDate: string;
      funds: number;
      median: number | null;
      low: number | null;
      high: number | null;
      /** The most funds at one mark (within 0.5%), and that mark. */
      agreeFunds: number;
      agreeMark: number | null;
      /** The firms that advise those funds: many funds of one firm are one opinion. */
      agreeFirms: number;
      spreadPct: number | null;
      /** Funds left out of median, low, high and spread: their own lots under the label carry several marks. */
      mixedFunds: number;
      firms: { id: number; name: string }[];
    }[];
    marks: ClassMark[];
  }[];
  /** Filings that mark two or more classes apart: each class against the filing's lowest (F30). */
  withinFiling: {
    fundKey: string;
    fund: string;
    firm: string | null;
    firms: FirmRef[];
    cik: string;
    markDate: string;
    accession: string;
    classes: { instrument: string; pricePerShare: number; vsLowPct: number }[];
  }[];
}

export interface MarkSeries extends Envelope {
  company: Company;
  classes: string[];
  /** One firm's funds on one class at one mark date. */
  firmSeries: {
    markDate: string;
    instrument: string;
    firmId: number;
    firm: string;
    funds: number;
    median: number;
    low: number;
    high: number;
  }[];
  series: {
    markDate: string;
    instrument: string;
    funds: number;
    firms: number;
    median: number | null;
    low: number | null;
    high: number | null;
  }[];
  roundPrices?: RoundPrice[];
}

export interface Firm {
  id: number;
  name: string;
  fundsManaged: number;
  fundsHolding: number;
  companies: number;
  value: number;
}

/** /api/firms: firm values count a co-advised fund for each firm; uniqueValue counts each fund once, over all firms. */
export interface FirmList extends Envelope {
  date: string;
  knownAsOf?: string;
  categories?: string[];
  count: number;
  uniqueValue: number;
  uniqueFunds: number;
  results: Firm[];
}

export interface FirmBook extends Envelope {
  firm: { id: number; name: string; fundsManaged: number; fundsSubadvised: number };
  date: string;
  value: number;
  companies: number;
  byCompany: {
    companyId: number;
    name: string;
    tracked: boolean;
    value: number;
    funds: number;
    positions: {
      fundKey: string;
      fund: string;
      cik: string;
      markDate: string;
      accession: string;
      instrument: string;
      title: string;
      balance: number | null;
      unit: string | null;
      pricePerShare: number | null;
      pricePerUnit: number | null;
      value: number;
      pctNav: number | null;
      viaSpv: boolean;
      cost?: Cost;
    }[];
    cost?: CostTotal;
  }[];
  byFund: (FundRef & {
    markDate: string;
    accession: string;
    netAssets: number | null;
    label: string;
    value: number;
    companies: number;
  })[];
}

export interface FundInfo {
  fundKey: string;
  cik: string;
  seriesId: string | null;
  seriesName: string | null;
  registrant: string;
  firstReportDate: string;
  lastReportDate: string;
  lastAccession: string;
  lastNetAssets: number | null;
  filings: number;
  inactive: boolean;
}

export interface FundFilings extends Envelope {
  /** firms: its advisers by its latest N-CEN (not sub-advisers), as on every holders list. */
  fund: FundInfo & { firms: FirmRef[] };
  filings: {
    accession: string;
    reportDate: string;
    filingDate: string;
    form: string;
    source: string;
    versions: number;
    netAssets: number | null;
  }[];
}

export interface TopCompanies extends Envelope {
  date: string;
  /** Set when only filings made by this day count (?known=1). */
  knownAsOf?: string;
  companies: number;
  totalValue: number;
  /** The newest mark date in force among every row of the list (null when empty). */
  newestMark: string | null;
  results: {
    rank: number;
    companyId: number;
    name: string;
    category: CompanyCategory;
    sector?: string | null;
    industry?: string | null;
    industryLabel?: string | null;
    themes?: string[];
    tracked: boolean;
    funds: number;
    value: number;
    oldestMark: string;
    newestMark: string;
    indirectValue: number;
  }[];
}

export interface Feed extends Envelope {
  since: string;
  until: string;
  /** Who: tracked companies or every reviewed private company. */
  scope: string;
  /** The firm and fund filters applied (P6b W4). */
  filters?: ScopeEcho['scope'];
  count: number;
  /** Every match (F16); `events` is one page of them. */
  total: number;
  /** Events by type over every match; mark moves (unchanged shares) as markMoved. */
  breakdown: Partial<
    Record<'new' | 'added' | 'reduced' | 'mixed' | 'exited' | 'zeroed' | 'markMoved' | 'unchanged', number>
  >;
  offset: number;
  limit: number;
  truncated: boolean;
  events: ChangeEvent[];
}

// ── P6b W1/W2: analysis answers (lib/services/analysis.js) ──

export interface ScopeEcho {
  scope?: { firm?: number[]; fund?: string[]; class?: string[]; kind?: string[] } | null;
  /** Set when the answer covers only these company categories (?category=; review 2026-10-18 W4). */
  categories?: string[];
}

export interface BridgeStep {
  key: 'firstReported' | 'added' | 'reduced' | 'exited' | 'mark' | 'valueOnly' | 'started' | 'stopped';
  label: string;
  value: number;
  events: number;
}

export interface Bridge extends Envelope, ScopeEcho {
  from: string;
  to: string;
  label: string;
  start: { value: number; funds: number };
  end: { value: number; funds: number };
  steps: BridgeStep[];
  positionEffect: number;
  markEffect: number;
  /** Funds that started or stopped filing, and rows with no share count: start + positions + marks + other = end. */
  otherEffect: number;
  residual: number;
  reconciled: boolean;
}

export type PivotMetric =
  | 'value'
  | 'holders'
  | 'firstReported'
  | 'added'
  | 'reduced'
  | 'exited'
  | 'mark'
  | 'valueOnly'
  | 'started'
  | 'stopped'
  | 'positionEffect'
  | 'markEffect';

export type PivotCells = Record<PivotMetric, number[]> & {
  startValue: number;
  /** Class rows only: prior value of holdings the filer relabeled into (+) or out of (−) the class. */
  relabeled?: number[];
};

export interface Pivot extends Envelope, ScopeEcho {
  rows: 'firm' | 'fund' | 'company' | 'class' | 'sector' | 'industry' | 'theme';
  /** Sector, industry and theme rows: false for themes, which overlap and do not add up. */
  additive?: boolean;
  taxonomyVersion?: string;
  period: 'month' | 'quarter' | 'year';
  /** Set when one sector, industry or theme narrows the answer. */
  group?: { level: SectorLevel; key: string };
  from: string;
  to: string;
  label: string;
  periods: { label: string; from: string; to: string; partial: boolean }[];
  metrics: PivotMetric[];
  count: number;
  results: (PivotCells & { key: string | number; label: string })[];
  total: PivotCells;
}

/** One change leg of one fund at one filing (position facts). */
export interface FactLeg {
  fundKey?: string;
  markDate: string;
  accession: string;
  filingDate: string;
  prevMarkDate: string | null;
  prevAccession: string | null;
  nextMarkDate: string | null;
  event: string;
  label: string;
  change: string;
  instrumentKey: string;
  rekeyedFrom: string | null;
  mergedKeys: string[] | null;
  classLabel: string;
  instrument: string | null;
  kind: 'direct' | 'spv' | 'fund';
  unit: string | null;
  title: string | null;
  balance: number | null;
  prevBalance: number | null;
  price: number | null;
  prevPrice: number | null;
  perShare: boolean;
  value: number;
  prevValue: number;
  split: number | null;
  positionEffect: number;
  markEffect: number;
  otherEffect: number;
  pctNav: number | null;
  cost?: Cost;
}

export interface LegsAt extends Envelope, ScopeEcho {
  date: string;
  legs: (FactLeg & { fundKey: string })[];
}

export interface PositionHistory extends Envelope, ScopeEcho {
  fund: FundRef & { label: string };
  legs: FactLeg[];
}

export interface FilingRow {
  fundKey: string;
  cik: string;
  registrant: string;
  seriesName: string | null;
  markDate: string;
  filingDate: string;
  accession: string;
  rowKey: string;
  issuerName: string | null;
  title: string | null;
  otherId: string | null;
  otherIdDesc: string | null;
  cusip: string | null;
  isin: string | null;
  lei: string | null;
  restricted: string | null;
  assetCat: string | null;
  instrumentType: string;
  unit: string | null;
  balance: number | null;
  valueUsd: number;
  pctNav: number | null;
  fvLevel: string | null;
  country: string | null;
  viaSpv: boolean;
  counts: boolean;
  /** The admitted N-CSR cost line joined to this row (P15), as printed; absent elsewhere. */
  ncsr?: NcsrLine;
}

export interface NcsrLine {
  accession: string;
  cik: string;
  form: string;
  periodEnd: string;
  filingDate: string;
  security: string;
  costUsd: number;
  acquiredFirst: string;
  acquiredLast: string;
  /** N-PORT rows the line covers (one line for several legs): its cost is the line's. */
  rows: number;
}

export interface FilingRows extends Envelope, ScopeEcho {
  from: string | null;
  to: string | null;
  count: number;
  /** Distinct filings and funds over every matching row (not only the rows returned). */
  filings: number;
  funds: number;
  truncated: boolean;
  rows: FilingRow[];
  /** N-CSR filings whose admitted cost lines join the rows returned (P15); absent when none. */
  ncsrFilings?: number;
}

export interface Leadership extends Envelope, ScopeEcho {
  tolerancePct: number;
  levels: {
    instrument: string;
    mark: number;
    firstDate: string;
    firms: number;
    adopters: {
      firmId: number;
      firm: string;
      markDate: string;
      mark: number;
      prevMarkDate: string;
      prevMark: number;
      lagDays: number;
      movePct: number;
      funds: number;
    }[];
  }[];
  firms: { firmId: number; firm: string; levels: number; first: number; medianLagDays: number | null }[];
}

export interface CompanyHistory extends Envelope, ScopeEcho {
  firstMarkDate: string | null;
  lastMarkDate: string | null;
  funds: (FundRef & {
    label: string;
    firstMarkDate: string;
    lastMarkDate: string;
    series: {
      instrumentKey: string;
      title: string;
      instrumentLabel: string;
      chartUnit: string;
      points: {
        markDate: string;
        accession: string;
        balance: number | null;
        unit: string | null;
        valueUsd: number;
        pricePerShare: number | null;
        pricePerUnit: number | null;
        splitFactor: number;
        split: number | null;
        kind: 'direct' | 'spv' | 'fund';
      }[];
    }[];
  })[];
}

// ── P6b W3: firm and fund pages ──

export interface Timeline extends Envelope {
  firm?: number;
  fund?: string;
  asOf: string;
  attribution: string;
  companies: {
    companyId: number;
    name: string;
    firstHeld: string;
    /** null = still held as of asOf */
    lastHeld: string | null;
    spans: { from: string; until: string | null }[];
    value: number;
    funds: number;
    positionEffect: number;
    markEffect: number;
    events: {
      markDate: string;
      type: string;
      label: string;
      funds: number;
      valueChange: number;
      positionEffect: number;
      markEffect: number;
    }[];
  }[];
}

export interface MarksVsOthers extends Envelope {
  firm?: number;
  fund?: string;
  date: string;
  tolerancePct: number;
  summary: {
    positions: number;
    compared: number;
    above: number;
    same: number;
    below: number;
    valueAbove: number;
    valueSame: number;
    valueBelow: number;
  };
  rows: {
    companyId: number;
    company: string;
    classLabel: string;
    markDate: string;
    /** null when this side's funds file several marks under the label (left out). */
    mark: number | null;
    funds: number;
    value: number;
    othersMedian: number | null;
    othersLow: number | null;
    othersHigh: number | null;
    otherFunds: number;
    otherFirms: number;
    diffPct: number | null;
    position:
      | 'above'
      | 'same'
      | 'below'
      | 'no other fund that date'
      | 'no comparable fund that date'
      | 'several marks under this label';
    /** Funds left out on this side / the others' side: several marks under one label (review 2026-10-18 #5). */
    mixedFunds: number;
    otherMixedFunds: number;
  }[];
}

export interface FirmChanges extends Envelope {
  firm: { id: number; name: string };
  since: string;
  until: string;
  count: number;
  offset: number;
  byType: Record<string, number>;
  totals: { valueChange: number; positionEffect: number; markEffect: number; otherEffect: number };
  events: ChangeEvent[];
}

/** What a private holding is (lib/services/fund.js PRIVATE_KINDS). */
export type PrivateKind = 'company' | 'fund' | 'clo' | 'insurance' | 'vehicle';

/** One holding row in X-Ray's shape (lib/services/fund.js forDisplay). */
export interface XrayHolding {
  name: string;
  title: string;
  shares: number | null;
  marketValue: number;
  pricePerShare: number | null;
  unit: string | null;
  perShare: boolean;
  instrumentType: string;
  instrumentLabel: string;
  instrumentKey: string;
  filerId: string | null;
  fairValLevel: string | null;
  isRestrictedSec: string | null;
  pctOfNetAssets: number | null;
  country: string | null;
  rowKey: string;
  privateKind: PrivateKind;
  company: { id: number; name: string; tracked: boolean } | null;
  unreviewed: { key: string; name?: string } | null;
  labels: string[];
  reason?: string;
  cost?: Cost;
}

export interface Xray extends Envelope {
  fund: FundInfo;
  xray: {
    fund: { seriesName: string | null; registrantName: string; reportDate: string; netAssets: number | null };
    filing: { accession: string; reportDate: string; filingDate: string; form: string; versions: number; cik: string };
    markDate: string;
    accession: string;
    totalHoldingsCount: number;
    publicHoldingsCount: number;
    privateHoldingsCount: number;
    privateValueUSD: number;
    privateByKind: Record<PrivateKind, { label: string; rows: number; valueUSD: number }>;
    totalValueUSD: number;
    /** null unless the filing reports positive net assets (never total value under this label) */
    privatePctOfNetAssets: number | null;
    privatePctOfHoldingsValue: number | null;
    listedValueUSD: number;
    debtValueUSD: number;
    byCountry: Record<string, number>;
    privateHoldings: XrayHolding[];
    notPrivate: XrayHolding[];
    capitalStructure: {
      issuer: string;
      totalValueUSD: number;
      pctOfNetAssets: number | null;
      byType: Record<string, number>;
      debtPctOfExposure: number;
      weightedDebtCouponPct: number | null;
      instruments: {
        title: string;
        instrumentType: string;
        instrumentLabel: string;
        marketValue: number;
        shares: number | null;
        couponPct: number | null;
        maturity: string | null;
      }[];
    }[];
    /** lists cut to the `shown` largest rows by value; the counts are the full lists' (lib/services/fund.js forDisplay) */
    truncated: { shown: number; privateHoldings: number; notPrivate: number } | null;
    /** Private rows with a cost (P15): their count, value, cost, and share of private value. */
    costCoverage?: {
      positions: number;
      valueUsd: number;
      costUsd: number;
      share: number | null;
      valueToCost: number | null;
    };
  };
}

interface Delta {
  current: number | null;
  prior: number | null;
  delta: number | null;
  deltaPct: number | null;
}

export interface XrayCompare extends Envelope {
  fund: FundInfo;
  current: { accession: string; markDate: string; privateValueUSD: number; privateHoldingsCount: number };
  prior: { accession: string; markDate: string; privateValueUSD: number; privateHoldingsCount: number } | null;
  comparison: {
    totals: {
      privateValueUSD: Delta;
      privateHoldingsCount: Delta;
      issuerCount: Delta;
      newCount: number;
      exitedCount: number;
      continuingCount: number;
      valueChangeFromPrice: { amount: number; pct?: number };
      valueChangeFromShares: { amount: number; pct?: number };
      valueChangeOther: { amount: number };
    };
    positions: {
      key: string;
      splitRatio: number | null;
      name: string;
      title: string;
      instrumentLabel: string;
      status: string;
      shares: Delta;
      marketValue: Delta;
      pricePerShare: Delta;
      pctOfNetAssets: Delta;
      priceEffectUSD: number | null;
      shareEffectUSD: number | null;
    }[];
  } | null;
  positionsTotal?: number;
}

export interface XrayReturns extends Envelope {
  fund: FundInfo;
  filings: { accession: string; markDate: string }[];
  returns: {
    summary: {
      positionCount: number;
      invested: number;
      realized: number;
      currentValue: number;
      moic: number | null;
      irr: number | null;
      partialSales: number;
      leftPrivateBook: number;
      windowStartCount: number;
      excludedCount: number;
      firstDate: string;
      lastDate: string;
      periodCount: number;
    };
    positions: {
      name: string;
      title: string;
      instrumentLabel: string;
      status: string;
      firstDate: string;
      lastDate: string;
      entryIsWindowStart: boolean;
      lotsUnavailable: boolean;
      chainedFrom: string | null;
      invested: number;
      realized: number;
      currentValue: number;
      moic: number | null;
      irr: number | null;
      events: { type: string; date: string; ratio?: number }[];
    }[];
  };
}

// ── P6b W4: Explore drill, Market movers and newly reported, watchlist, Compare ──

export interface DrillEvent {
  fundKey: string;
  fundLabel?: string;
  cik?: string;
  companyId: number;
  company?: string;
  markDate: string;
  /** null for a fund that stopped filing (dated the day it dropped out). */
  accession: string | null;
  lastAccession: string;
  filingDate: string | null;
  event: string;
  label: string;
  amount: number;
  legs: (FactLeg & { step: string; amount: number })[];
}

export interface Drill extends Envelope, ScopeEcho {
  rows: Pivot['rows'];
  key: string | number | null;
  rowLabel: string;
  metric: PivotMetric;
  /** Set when one sector, industry or theme narrows the answer. */
  group?: { level: SectorLevel; key: string };
  from: string;
  to: string;
  tracked?: boolean;
  label: string;
  total: number;
  funds: number;
  legCount: number;
  count: number;
  events: DrillEvent[];
}

export interface Mover extends RowLabels {
  companyId: number;
  name: string;
  category?: CompanyCategory;
  startValue: number;
  endValue: number;
  startFunds: number;
  endFunds: number;
  markEffect: number;
  positionEffect: number;
  firstReported: number;
  added: number;
  reduced: number;
  exited: number;
  started: number;
  stopped: number;
  valueOnly: number;
}

export interface Movers extends Envelope {
  from: string;
  to: string;
  tracked?: boolean;
  label: string;
  companies: number;
  markUp: Mover[];
  markDown: Mover[];
  flowIn: Mover[];
  flowOut: Mover[];
}

export interface NewlyReported extends Envelope {
  from: string;
  to: string;
  label: string;
  count: number;
  results: {
    companyId: number;
    name: string;
    category?: CompanyCategory;
    sector?: string | null;
    industry?: string | null;
    industryLabel?: string | null;
    themes?: string[];
    tracked: boolean;
    firstMarkDate: string;
    firstFunds: number;
    firstValue: number;
    firstAccession: string;
    firstFund: string;
    firstFundLabel?: string;
    cik?: string;
    how: string[];
    funds: number;
    value: number;
  }[];
}

export type WatchKind = 'company' | 'firm' | 'fund';

export interface WatchlistAnswer extends Envelope {
  date: string;
  yearAgo: string;
  label: string;
  items: {
    kind: WatchKind;
    key: number | string;
    label: string | null;
    /** live; listed (reviewed public); merged into `successor`; dropped; unknown id. Numbers are null unless live. */
    status: SubjectStatus;
    value: number | null;
    funds: number | null;
    companies: number | null;
    valueYearAgo: number | null;
    fundsYearAgo: number | null;
    positionEffect: number | null;
    markEffect: number | null;
  }[];
}

export interface TrackedDashboard extends Envelope {
  date: string;
  yearAgo: string;
  companies: ({
    companyId: number;
    name: string;
    funds: number;
    value: number;
    fundsYearAgo: number;
    valueYearAgo: number;
    holderChange: number;
  } & MarkSummary)[];
}

/** One company's marks as of a date (lib/services/dashboard.js markSummary). */
export interface MarkSummary {
  companyId: number;
  mainClass: string | null;
  /** The class name is only a kind (Common, Preferred): funds may hold different securities under it. */
  classIsGeneral: boolean;
  markDate: string | null;
  median: number | null;
  markChange12mPct: number | null;
  markChangeFunds: number;
  dispersionPct: number | null;
  dispersionFunds: number;
  low: number | null;
  high: number | null;
  /** The most funds at one mark (within 0.5%) of dispersionFunds, and that mark. */
  agreeFunds: number;
  agreeMark: number | null;
  /** The firms that advise those funds: many funds of one firm are one opinion. */
  agreeFirms: number;
  /** Funds with the same mark on 3+ reports in a row while the class median moved over 1%. */
  staleFunds: number;
  /** The same on exactly 2 reports, funds not already in staleFunds. */
  repeatedFunds: number;
}

/** /api/market/marks: the marks of every company in /api/market/top at the same date. */
export interface MarketMarks extends Envelope {
  date: string;
  yearAgo: string;
  results: MarkSummary[];
}

/** /api/market/funds: every fund with private holdings, each once. */
export interface FundList extends Envelope {
  date: string;
  knownAsOf?: string;
  categories?: string[];
  group?: { level: string; key: string };
  count: number;
  totalValue: number;
  results: {
    rank: number;
    fundKey: string;
    label: string;
    cik: string;
    registrant: string | null;
    seriesName: string | null;
    accession: string;
    markDate: string;
    firms: { id: number; name: string }[];
    value: number;
    companies: number;
    largest: { companyId: number; name: string; value: number };
    netAssets: number | null;
    shareOfNetAssets: number | null;
  }[];
}

/** What a saved or compared subject is now (lib/services/analysis.js watchStatus). */
export interface SubjectStatus {
  state: 'live' | 'listed' | 'merged' | 'dropped' | 'unknown';
  successor?: number;
  name?: string;
}

export interface CompareMark {
  markDate: string;
  median: number;
  low: number;
  high: number;
  funds: number;
}

export interface Compare extends Envelope {
  rows: Pivot['rows'];
  period: Pivot['period'];
  from: string;
  to: string;
  label: string;
  periods: Pivot['periods'];
  metrics: PivotMetric[];
  count: number;
  /** A subject that is not live (unknown, listed, merged, dropped) has null numbers, never zeros (review R15). */
  results: (Record<PivotMetric, (number | null)[]> & {
    startValue: number | null;
    status: SubjectStatus;
    key: string | number;
    label: string | null;
    companies: number | null;
    funds: number | null;
    oldestMark: string | null;
    newestMark: string | null;
    markClass?: string;
    marks?: CompareMark[];
    spread?: { markDate: string; pct: number; funds: number } | null;
  })[];
}

// ---- Sectors, industries and themes (P14, ADR 0010) ----

export type SectorLevel = 'sector' | 'industry' | 'theme';

export interface Taxonomy {
  version: string | null;
  sectors: { code: string; name: string; industries: { code: string; name: string; definition: string }[] }[];
  themes: { code: string; name: string; definition: string }[];
}

/** Holdings by sector, industry or theme as of a date (adds up to Market's operating-company total). */
export interface SectorTotals extends Envelope {
  taxonomy: Taxonomy;
  date: string;
  knownAsOf?: string;
  level: SectorLevel;
  additive: boolean;
  taxonomyVersion: string | null;
  companies: number;
  totalValue: number;
  newestMark: string | null;
  groups: {
    key: string;
    label: string;
    sector?: string;
    value: number;
    share: number | null;
    companies: number;
    top: { companyId: number; name: string; value: number }[];
  }[];
}

export interface SectorCompanies extends Envelope {
  date: string;
  knownAsOf?: string;
  level: SectorLevel;
  key: string;
  label: string;
  companies: number;
  totalValue: number;
  marketTotal: number;
  results: {
    rank: number;
    companyId: number;
    name: string;
    funds: number;
    value: number;
    oldestMark: string;
    newestMark: string;
    tracked: boolean;
    industry: string | null;
    industryLabel: string | null;
    themes: string[];
    labelConfidence: string | null;
  }[];
}

export interface MarkIndexPoint {
  date: string;
  label: string;
  partial: boolean;
  companies: number;
  chains: number;
  sufficient: boolean;
  index: number | null;
  p25: number | null;
  p75: number | null;
  valueIndex: number | null;
  change: number | null;
  median: number | null;
  valueChange: number | null;
  unchanged: number | null;
  up: number | null;
  down: number | null;
}

/** The per-share mark index (repeat sales over each fund's own security). */
export interface MarkIndex extends Envelope {
  level: SectorLevel;
  period: 'month' | 'quarter' | 'year';
  from: string;
  to: string;
  newestMark: string | null;
  method: { chains: string; company: string; group: string; minimum: string };
  additive: boolean;
  taxonomyVersion: string | null;
  groups: { key: string; label: string; cohort: number; points: MarkIndexPoint[] }[];
}

export interface MarkChanges extends Envelope {
  level: SectorLevel;
  key: string;
  label: string;
  from: string;
  to: string;
  companies: {
    companyId: number;
    name: string;
    change: number | null;
    funds: number;
    chains: number;
    stillMarked: number;
    path: { date: string; level: number | null }[];
  }[];
}

/** A list row's sector labels (Market, movers, newly reported). */
export interface RowLabels {
  sector?: string | null;
  industry?: string | null;
  industryLabel?: string | null;
  themes?: string[];
}

export interface TaxonomyAnswer extends Envelope, Taxonomy {}
