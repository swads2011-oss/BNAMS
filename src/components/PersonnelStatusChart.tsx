import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { BarChart3, PieChart as PieChartIcon } from 'lucide-react';
import { UserRoleProfile } from '../types/navy';
import { useLanguage } from '../context/LanguageContext';

interface PersonnelStatusChartProps {
  personnelList: UserRoleProfile[];
}

interface StatusConfigItem {
  key: 'present' | 'leave' | 'ty_duty' | 'absent' | 'hospital' | 'break_out' | 'awol' | 'custody';
  labelBn: string;
  labelEn: string;
  shortLabelBn: string;
  shortLabelEn: string;
  color: string;
}

const STATUS_DEFINITIONS: StatusConfigItem[] = [
  {
    key: 'present',
    labelBn: 'কর্মস্থলে উপস্থিত (Present)',
    labelEn: 'Present on Duty',
    shortLabelBn: 'উপস্থিত',
    shortLabelEn: 'Present',
    color: '#059669',
  },
  {
    key: 'leave',
    labelBn: 'ছুটিতে (On Leave)',
    labelEn: 'On Leave',
    shortLabelBn: 'ছুটি',
    shortLabelEn: 'Leave',
    color: '#2563eb',
  },
  {
    key: 'ty_duty',
    labelBn: 'অস্থায়ী কর্তব্যে (Ty Duty)',
    labelEn: 'Temporary Duty (TAD)',
    shortLabelBn: 'টিএডি',
    shortLabelEn: 'Ty Duty',
    color: '#d97706',
  },
  {
    key: 'absent',
    labelBn: 'অনুপস্থিত (Absent)',
    labelEn: 'Absent',
    shortLabelBn: 'অনুপস্থিত',
    shortLabelEn: 'Absent',
    color: '#e11d48',
  },
  {
    key: 'hospital',
    labelBn: 'হাসপাতালে ভর্তি (Hospital)',
    labelEn: 'Hospitalized (CMH)',
    shortLabelBn: 'হাসপাতাল',
    shortLabelEn: 'Hospital',
    color: '#ea580c',
  },
  {
    key: 'break_out',
    labelBn: 'অবৈধ ঘাঁটি ত্যাগ (Breaking Out)',
    labelEn: 'Breaking Out',
    shortLabelBn: 'ঘাঁটি ত্যাগ',
    shortLabelEn: 'Break Out',
    color: '#dc2626',
  },
  {
    key: 'awol',
    labelBn: 'পলায়ন (AWOL)',
    labelEn: 'AWOL / Deserter',
    shortLabelBn: 'পলায়ন',
    shortLabelEn: 'AWOL',
    color: '#991b1b',
  },
  {
    key: 'custody',
    labelBn: 'নজরদারিতে / কাস্টডি (Custody)',
    labelEn: 'Custody',
    shortLabelBn: 'কাস্টডি',
    shortLabelEn: 'Custody',
    color: '#7c3aed',
  },
];

export const PersonnelStatusChart: React.FC<PersonnelStatusChartProps> = ({ personnelList }) => {
  const { language } = useLanguage();
  const [chartView, setChartView] = useState<'both' | 'bar' | 'pie'>('both');

  const chartData = useMemo(() => {
    const total = personnelList.length || 1;
    return STATUS_DEFINITIONS.map((cfg) => {
      const matched = personnelList.filter((p) => (p.serviceStatus || 'present') === cfg.key);
      const officers = matched.filter((p) => p.type === 'officer').length;
      const sailors = matched.filter((p) => p.type === 'sailor').length;
      const count = matched.length;
      return {
        key: cfg.key,
        name: language === 'bn' ? cfg.shortLabelBn : cfg.shortLabelEn,
        fullName: language === 'bn' ? cfg.labelBn : cfg.labelEn,
        count,
        officers,
        sailors,
        percent: Number(((count / total) * 100).toFixed(1)),
        color: cfg.color,
      };
    });
  }, [personnelList, language]);

  const activePieData = useMemo(() => {
    return chartData.filter((item) => item.count > 0);
  }, [chartData]);

  const totalCount = personnelList.length;
  const presentCount = chartData.find((d) => d.key === 'present')?.count || 0;
  const awayCount = totalCount - presentCount;

  if (totalCount === 0) return null;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-4">
      {/* Header & View Mode Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <h3 className="font-extrabold text-slate-900 text-sm sm:text-base flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-blue-900" />
            <span>
              {language === 'bn'
                ? 'পার্সোনেল স্টেট ও উপস্থিতি বিশ্লেষণ চার্ট (Personnel Status Distribution)'
                : 'Personnel Status Distribution Analytics'}
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {language === 'bn'
              ? `মোট ${totalCount} জন সদস্য · উপস্থিত: ${presentCount} জন (${Math.round((presentCount / totalCount) * 100)}%) · বাইরে/অনুপস্থিত: ${awayCount} জন`
              : `Total: ${totalCount} Personnel · Present: ${presentCount} (${Math.round((presentCount / totalCount) * 100)}%) · Away/Absent: ${awayCount}`}
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setChartView('both')}
            className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
              chartView === 'both'
                ? 'bg-blue-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {language === 'bn' ? 'সমন্বিত দৃশ্য' : 'Combined'}
          </button>
          <button
            type="button"
            onClick={() => setChartView('bar')}
            className={`px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
              chartView === 'bar'
                ? 'bg-blue-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>{language === 'bn' ? 'বার চার্ট' : 'Bar'}</span>
          </button>
          <button
            type="button"
            onClick={() => setChartView('pie')}
            className={`px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
              chartView === 'pie'
                ? 'bg-blue-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <PieChartIcon className="w-3.5 h-3.5" />
            <span>{language === 'bn' ? 'ডোনাট চার্ট' : 'Donut'}</span>
          </button>
        </div>
      </div>

      {/* Status Ratio Strip (Quick Ratio Overview across Present, Leave, Ty Duty, Absent, AWOL, etc.) */}
      <div className="space-y-2">
        <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex border border-slate-200">
          {activePieData.map((item) => (
            <div
              key={`ratio-${item.key}`}
              style={{ width: `${item.percent}%`, backgroundColor: item.color }}
              title={`${item.fullName}: ${item.count} (${item.percent}%)`}
              className="h-full transition-all duration-300"
            />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          {chartData
            .filter((d) => d.count > 0 || d.key === 'present' || d.key === 'leave' || d.key === 'awol')
            .map((item) => (
              <div
                key={`pill-${item.key}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="font-semibold text-slate-700">{item.name}:</span>
                <span className="font-mono font-extrabold text-slate-900">
                  {item.count} ({item.percent}%)
                </span>
              </div>
            ))}
        </div>
      </div>

      {/* Charts Grid */}
      <div
        className={`grid gap-5 ${
          chartView === 'both' ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'
        }`}
      >
        {/* Bar Chart: Status Counts Breakdown (Officers vs Sailors) */}
        {(chartView === 'both' || chartView === 'bar') && (
          <div
            className={`${
              chartView === 'both' ? 'lg:col-span-7' : ''
            } bg-slate-50/70 rounded-xl border border-slate-200 p-4`}
          >
            <div className="text-xs font-bold text-slate-800 mb-3 flex items-center justify-between">
              <span>
                {language === 'bn'
                  ? 'স্ট্যাটাস অনুযায়ী কর্মকর্তা ও নাবিক সংখ্যা'
                  : 'Status Count by Officers & Sailors'}
              </span>
              <span className="text-[10.5px] font-normal text-slate-500">
                {language === 'bn' ? 'লাইভ পার্সোনেল বোর্ড ডাটা' : 'Live Personnel Board'}
              </span>
            </div>
            <div className="w-full h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }}
                    interval={0}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#475569' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                    labelFormatter={(_label, payload) => {
                      const row = payload?.[0]?.payload;
                      return row ? `${row.fullName} (${row.count} / ${row.percent}%)` : '';
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                  <Bar
                    dataKey="officers"
                    name={language === 'bn' ? 'কর্মকর্তা (Officers)' : 'Officers'}
                    stackId="personnel"
                    fill="#1e3a8a"
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar
                    dataKey="sailors"
                    name={language === 'bn' ? 'নাবিক (Sailors)' : 'Sailors'}
                    stackId="personnel"
                    fill="#0ea5e9"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Donut Chart: Proportional Status Distribution */}
        {(chartView === 'both' || chartView === 'pie') && (
          <div
            className={`${
              chartView === 'both' ? 'lg:col-span-5' : ''
            } bg-slate-50/70 rounded-xl border border-slate-200 p-4 flex flex-col justify-between`}
          >
            <div className="text-xs font-bold text-slate-800 mb-2 flex items-center justify-between">
              <span>
                {language === 'bn'
                  ? 'স্টেট ভিত্তিক আনুপাতিক হার (%)'
                  : 'Proportional Status Share (%)'}
              </span>
              <span className="text-[10.5px] font-mono text-slate-500">N = {totalCount}</span>
            </div>

            <div className="w-full h-56 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={activePieData}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={2}
                  >
                    {activePieData.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} stroke="#ffffff" strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                    formatter={(value: unknown, _name: unknown, props: { payload?: { fullName?: string; percent?: number } }) => [
                      `${value} ${language === 'bn' ? 'জন' : 'personnel'} (${props?.payload?.percent ?? 0}%)`,
                      props?.payload?.fullName || '',
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>

              {/* Center Total Strength Label */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-extrabold font-mono text-slate-900 leading-none">
                  {totalCount}
                </span>
                <span className="text-[10px] font-semibold text-slate-500 mt-0.5">
                  {language === 'bn' ? 'মোট সদস্য' : 'Total'}
                </span>
              </div>
            </div>

            {/* Clean Color Legend Grid */}
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-2 border-t border-slate-200 text-[11px]">
              {activePieData.map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-slate-700 truncate font-medium">{item.name}</span>
                  </div>
                  <span className="font-mono font-bold text-slate-900 shrink-0">
                    {item.count} ({item.percent}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
