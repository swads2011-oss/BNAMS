import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  LabelList,
} from 'recharts';
import { BarChart3, ChevronRight, Plus } from 'lucide-react';
import { Application } from '../types/navy';
import { useLanguage } from '../context/LanguageContext';
import { toBengaliDigits, toEnglishDigits } from '../utils/genformGenerator';

interface MonthlyCategorySummaryCardProps {
  applications: Application[];
  isApplicant?: boolean;
  allowRankFilter?: boolean;
  scopeLabelBn?: string;
  scopeLabelEn?: string;
  onNavigate?: (
    tab: 'dashboard' | 'applications' | 'new_app' | 'ta_da' | 'ta_da_manual' | 'archive'
  ) => void;
  referenceDate?: Date;
}

interface CategoryConfig {
  key: string;
  labelBn: string;
  labelEn: string;
  fullLabelBn: string;
  fullLabelEn: string;
}

const CORE_CATEGORIES: CategoryConfig[] = [
  {
    key: 'leave',
    labelBn: 'ছুটি',
    labelEn: 'Leave',
    fullLabelBn: 'ছুটির আবেদন (Leave)',
    fullLabelEn: 'Leave',
  },
  {
    key: 'transfer',
    labelBn: 'স্থায়ী বদলি',
    labelEn: 'Transfer',
    fullLabelBn: 'স্থায়ী বদলি ও পদায়ন (Transfer)',
    fullLabelEn: 'Permanent Transfer',
  },
  {
    key: 'temporary_transfer',
    labelBn: 'অস্থায়ী বদলি',
    labelEn: 'TAD',
    fullLabelBn: 'অস্থায়ী বদলি / টিএডি (TAD)',
    fullLabelEn: 'Temporary Transfer (TAD)',
  },
  {
    key: 'ta_da',
    labelBn: 'টিএ / ডিএ',
    labelEn: 'TA/DA',
    fullLabelBn: 'ভ্রমণ ও দৈনিক ভাতা (TA/DA)',
    fullLabelEn: 'Travel & Daily Allowance (TA/DA)',
  },
  {
    key: 'marriage',
    labelBn: 'বিবাহ ভাতা',
    labelEn: 'Marriage',
    fullLabelBn: 'বিবাহ ভাতা (Marriage)',
    fullLabelEn: 'Marriage Allowance',
  },
  {
    key: 'education',
    labelBn: 'শিক্ষা ভাতা',
    labelEn: 'Education',
    fullLabelBn: 'শিক্ষা সহায়ক ভাতা (CEA)',
    fullLabelEn: 'Education Allowance',
  },
  {
    key: 'retirement',
    labelBn: 'অবসর / এলপিআর',
    labelEn: 'Retirement',
    fullLabelBn: 'অবসর / এলপিআর (LPR)',
    fullLabelEn: 'Retirement / LPR',
  },
  {
    key: 'clothing',
    labelBn: 'ক্লোথিং',
    labelEn: 'Clothing',
    fullLabelBn: 'সরকারি ক্লোথিং আইটেম পরিবর্তন',
    fullLabelEn: 'Govt. Clothing Exchange',
  },
  {
    key: 'other',
    labelBn: 'অন্যান্য',
    labelEn: 'Other',
    fullLabelBn: 'অন্যান্য আবেদন (Other)',
    fullLabelEn: 'Other Applications',
  },
];

const EXTRA_CATEGORY_LABELS: Record<string, { labelBn: string; labelEn: string }> = {
  promotion: {
    labelBn: 'পদোন্নতি',
    labelEn: 'Promotion',
  },
};

const MONTH_NAMES_BN = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

const MONTH_NAMES_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/**
 * Parses year and 1-based month from submissionDate strings cleanly without UTC midnight shift.
 */
function extractYearMonth(dateStr?: string | null): { year: number; month: number } | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const clean = toEnglishDigits(dateStr.trim());
  if (!clean) return null;

  if (clean.includes('T')) {
    const parsed = new Date(clean);
    if (!Number.isNaN(parsed.getTime())) {
      return { year: parsed.getFullYear(), month: parsed.getMonth() + 1 };
    }
  }

  const slashOrDash = clean.includes('/') ? clean.split('/') : clean.includes('-') ? clean.split('-') : null;
  if (slashOrDash && slashOrDash.length === 3) {
    const [p0, p1, p2] = slashOrDash.map((p) => Number.parseInt(p, 10));
    if (!Number.isNaN(p0) && !Number.isNaN(p1) && !Number.isNaN(p2)) {
      if (slashOrDash[0].length === 4) {
        // YYYY-MM-DD or YYYY/MM/DD
        return { year: p0, month: p1 };
      }
      if (slashOrDash[2].length === 4) {
        // DD-MM-YYYY or DD/MM/YYYY
        return { year: p2, month: p1 };
      }
    }
  }

  const fallback = new Date(clean);
  if (!Number.isNaN(fallback.getTime())) {
    return { year: fallback.getFullYear(), month: fallback.getMonth() + 1 };
  }
  return null;
}

export const MonthlyCategorySummaryCard: React.FC<MonthlyCategorySummaryCardProps> = ({
  applications,
  isApplicant = false,
  allowRankFilter = !isApplicant,
  scopeLabelBn,
  scopeLabelEn,
  onNavigate,
  referenceDate,
}) => {
  const { language } = useLanguage();
  const [rankScope, setRankScope] = useState<'all' | 'officer' | 'sailor'>('all');

  const now = useMemo(() => referenceDate || new Date(), [referenceDate]);
  const targetYear = now.getFullYear();
  const targetMonth = now.getMonth() + 1;

  const monthApps = useMemo(() => {
    return applications.filter((app) => {
      const ym = extractYearMonth(app.submissionDate);
      if (!ym) return false;
      if (ym.year !== targetYear || ym.month !== targetMonth) return false;
      if (rankScope !== 'all' && app.applicant?.type !== rankScope) return false;
      return true;
    });
  }, [applications, targetYear, targetMonth, rankScope]);

  const { chartData, totalCount, topCategory, activeCategoriesCount } = useMemo(() => {
    const countsByCategory = new Map<
      string,
      { total: number; approvedOrPromulgated: number; pending: number }
    >();

    for (const app of monthApps) {
      const catKey = (app.category || 'other').toLowerCase();
      const prev = countsByCategory.get(catKey) || {
        total: 0,
        approvedOrPromulgated: 0,
        pending: 0,
      };
      const isDone = app.status === 'approved' || app.status === 'promulgated';
      const isPending = app.status === 'submitted' || app.status === 'under_review';
      countsByCategory.set(catKey, {
        total: prev.total + 1,
        approvedOrPromulgated: prev.approvedOrPromulgated + (isDone ? 1 : 0),
        pending: prev.pending + (isPending ? 1 : 0),
      });
    }

    const categoryConfigs: CategoryConfig[] = [...CORE_CATEGORIES];
    for (const key of countsByCategory.keys()) {
      if (!categoryConfigs.some((c) => c.key === key)) {
        const extra = EXTRA_CATEGORY_LABELS[key];
        categoryConfigs.push({
          key,
          labelBn: extra?.labelBn || key,
          labelEn: extra?.labelEn || key.charAt(0).toUpperCase() + key.slice(1),
          fullLabelBn: extra?.labelBn || key,
          fullLabelEn: extra?.labelEn || key.charAt(0).toUpperCase() + key.slice(1),
        });
      }
    }

    const total = monthApps.length;
    const rows = categoryConfigs.map((cfg) => {
      const bucket = countsByCategory.get(cfg.key) || {
        total: 0,
        approvedOrPromulgated: 0,
        pending: 0,
      };
      return {
        key: cfg.key,
        name: language === 'bn' ? cfg.labelBn : cfg.labelEn,
        fullName: language === 'bn' ? cfg.fullLabelBn : cfg.fullLabelEn,
        count: bucket.total,
        approvedOrPromulgated: bucket.approvedOrPromulgated,
        pending: bucket.pending,
        sharePct: total > 0 ? Math.round((bucket.total / total) * 100) : 0,
      };
    });

    const highest = rows.reduce<(typeof rows)[number] | null>((best, curr) => {
      if (curr.count === 0) return best;
      if (!best || curr.count > best.count) return curr;
      return best;
    }, null);

    const activeCount = rows.filter((r) => r.count > 0).length;

    return {
      chartData: rows,
      totalCount: total,
      topCategory: highest,
      activeCategoriesCount: activeCount,
    };
  }, [monthApps, language]);

  const monthLabel =
    language === 'bn'
      ? `${MONTH_NAMES_BN[targetMonth - 1]} ${toBengaliDigits(targetYear)}`
      : `${MONTH_NAMES_EN[targetMonth - 1]} ${targetYear}`;

  const peakCount = topCategory?.count ?? 0;

  return (
    <section
      aria-label={
        language === 'bn'
          ? 'চলতি মাসের ক্যাটাগরি ভিত্তিক আবেদনের সারাংশ'
          : 'Current month applications by category'
      }
      className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4"
    >
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
        <div className="space-y-1 min-w-0">
          <h3 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-blue-900 shrink-0" />
            <span className="truncate">
              {language === 'bn'
                ? 'চলতি মাসের ক্যাটাগরি ভিত্তিক আবেদন সংখ্যা'
                : 'Current Month Applications by Category'}
            </span>
          </h3>

          {/* Clean unboxed metadata strip with typographic separators */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
            <span className="font-medium text-slate-700">{monthLabel}</span>
            {(scopeLabelBn || scopeLabelEn) && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-blue-900">
                  {language === 'bn' ? scopeLabelBn : scopeLabelEn}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {language === 'bn'
                ? `মোট আবেদন: ${toBengaliDigits(totalCount)}টি`
                : `Total: ${totalCount} ${totalCount === 1 ? 'application' : 'applications'}`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {language === 'bn'
                ? `সক্রিয় ক্যাটাগরি: ${toBengaliDigits(activeCategoriesCount)}টি`
                : `Active categories: ${activeCategoriesCount}`}
            </span>
            {topCategory && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-slate-700">
                  {language === 'bn' ? 'সর্বোচ্চ:' : 'Top:'}{' '}
                  <strong className="font-semibold text-slate-900">{topCategory.name}</strong>{' '}
                  <span className="font-mono tabular-nums">
                    ({language === 'bn' ? toBengaliDigits(topCategory.count) : topCategory.count})
                  </span>
                </span>
              </>
            )}
          </div>
        </div>

        {/* Interactive Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isApplicant && allowRankFilter && (
            <div
              role="group"
              aria-label={language === 'bn' ? 'শ্রেণি ফিল্টার' : 'Personnel filter'}
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs"
            >
              {(
                [
                  { id: 'all', labelBn: 'সকল', labelEn: 'All' },
                  { id: 'officer', labelBn: 'কর্মকর্তা', labelEn: 'Officers' },
                  { id: 'sailor', labelBn: 'নাবিক', labelEn: 'Sailors' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRankScope(tab.id)}
                  className={`px-3 py-1.5 rounded-md font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    rankScope === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {language === 'bn' ? tab.labelBn : tab.labelEn}
                </button>
              ))}
            </div>
          )}

          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('applications')}
              className="text-xs font-semibold text-blue-900 hover:text-blue-950 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <span>{language === 'bn' ? 'আবেদন তালিকা' : 'View All'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Bar Chart or Empty State */}
      {totalCount === 0 ? (
        <div className="py-10 px-4 text-center space-y-3 border border-dashed border-slate-200 rounded-lg bg-slate-50/50">
          <p className="text-sm font-semibold text-slate-700">
            {language === 'bn'
              ? `${monthLabel} মাসে এই ফিল্টারে কোনো আবেদন পাওয়া যায়নি`
              : `No applications submitted in ${monthLabel}`}
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {language === 'bn'
              ? 'চলতি মাসে ছুটি, বদলি, ভ্রমণ ভাতা বা অন্যান্য ক্যাটাগরিতে আবেদন দাখিল হলে এখানে বার চার্ট প্রদর্শিত হবে।'
              : 'Once applications for leave, transfer, TA/DA, or other categories are submitted this month, category totals will appear here.'}
          </p>
          {onNavigate && isApplicant && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => onNavigate('new_app')}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'নতুন আবেদন দাখিল করুন' : 'Submit New Application'}</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 20, right: 12, left: -16, bottom: 8 }}
                barCategoryGap="24%"
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                  interval={0}
                  tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(val) =>
                    language === 'bn' ? toBengaliDigits(Number(val)) : String(val)
                  }
                />
                <Tooltip
                  cursor={{ fill: 'rgba(241, 245, 249, 0.7)' }}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                  labelStyle={{ color: '#f8fafc', fontWeight: 700, marginBottom: '4px' }}
                  labelFormatter={(_label, payload) => {
                    const row = payload?.[0]?.payload as (typeof chartData)[number] | undefined;
                    return row ? row.fullName : '';
                  }}
                  formatter={(
                    value: unknown,
                    _name: unknown,
                    props: { payload?: (typeof chartData)[number] }
                  ) => {
                    const countNum = Number(value) || 0;
                    const row = props?.payload;
                    const countText =
                      language === 'bn' ? toBengaliDigits(countNum) : String(countNum);
                    const pctText =
                      language === 'bn'
                        ? toBengaliDigits(row?.sharePct ?? 0)
                        : String(row?.sharePct ?? 0);
                    return [
                      language === 'bn'
                        ? `${countText} টি আবেদন (${pctText}%)`
                        : `${countText} ${countNum === 1 ? 'application' : 'applications'} (${pctText}%)`,
                      language === 'bn' ? 'মোট সংখ্যা' : 'Count',
                    ];
                  }}
                />
                <Bar dataKey="count" radius={[5, 5, 0, 0]} maxBarSize={44}>
                  <LabelList
                    dataKey="count"
                    position="top"
                    formatter={(val: unknown) => {
                      const num = Number(val) || 0;
                      if (num === 0) return '';
                      return language === 'bn' ? toBengaliDigits(num) : String(num);
                    }}
                    style={{
                      fill: '#0f172a',
                      fontSize: '11px',
                      fontWeight: 700,
                      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                    }}
                  />
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={
                        entry.count === 0
                          ? '#e2e8f0'
                          : entry.count === peakCount
                          ? '#0f172a'
                          : '#1e3a8a'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Clean Tabular Category Breakdown Strip (single-level hairline grid, zero pill clutter) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-4 gap-y-2 pt-3 border-t border-slate-200">
            {chartData.map((item) => (
              <div key={item.key} className="flex items-baseline justify-between gap-2 py-0.5">
                <span className="text-xs text-slate-600 truncate" title={item.fullName}>
                  {item.name}
                </span>
                <span
                  className={`text-xs font-mono tabular-nums font-bold shrink-0 ${
                    item.count > 0 ? 'text-slate-900' : 'text-slate-400'
                  }`}
                >
                  {language === 'bn' ? toBengaliDigits(item.count) : item.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
