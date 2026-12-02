import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CATEGORY_COLORS, CurrencyCode, ExpenseCategory } from '../../types';
import { formatCurrency } from '../../utils/currency';

export interface CategorySlice {
  category: ExpenseCategory;
  amount: number;
  percentage: number;
}

export interface TrendPoint {
  label: string;
  amount: number;
  count: number;
}

export interface GroupBarPoint {
  name: string;
  amount: number;
  transactions: number;
}

export interface MemberContributionPoint {
  name: string;
  paid: number;
  share: number;
}

interface ChartBaseProps {
  currency: CurrencyCode;
  isDark?: boolean;
}

export const CategoryDonutChart: React.FC<
  ChartBaseProps & { data: CategorySlice[] }
> = ({ data, currency, isDark }) => {
  if (data.length === 0) {
    return (
      <div className="h-60 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        No categorized expenses yet.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="amount"
              nameKey="category"
              cx="50%"
              cy="50%"
              innerRadius={56}
              outerRadius={86}
              paddingAngle={2}
              stroke={isDark ? '#0F172A' : '#FFFFFF'}
              strokeWidth={2}
            >
              {data.map((entry) => (
                <Cell
                  key={entry.category}
                  fill={CATEGORY_COLORS[entry.category] ?? '#64748B'}
                />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: unknown) => [
                formatCurrency(Number(value ?? 0), currency),
                'Spent',
              ]}
              contentStyle={{
                backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                borderColor: isDark ? '#334155' : '#E2E8F0',
                borderRadius: '10px',
                fontSize: '12px',
                color: isDark ? '#F1F5F9' : '#1E293B',
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
        {data.map((slice) => (
          <div
            key={slice.category}
            className="flex items-center justify-between gap-2 text-xs py-1"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{
                  backgroundColor: CATEGORY_COLORS[slice.category] ?? '#64748B',
                }}
              />
              <span className="text-slate-700 dark:text-slate-300 truncate">
                {slice.category}
              </span>
            </div>
            <div className="flex items-center gap-2.5 shrink-0 font-mono tabular-nums">
              <span className="text-slate-500 dark:text-slate-400">
                {slice.percentage.toFixed(1)}%
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {formatCurrency(slice.amount, currency)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const SpendingTrendChart: React.FC<
  ChartBaseProps & { data: TrendPoint[] }
> = ({ data, currency, isDark }) => {
  if (data.length === 0) {
    return (
      <div className="h-60 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        Record expenses to visualize spending trends over time.
      </div>
    );
  }

  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="splitmateTrendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#356AE6" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#356AE6" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: axisColor }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: axisColor }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => formatCurrency(Number(v), currency, { compact: true })}
            width={60}
          />
          <Tooltip
            formatter={(value: unknown) => [
              formatCurrency(Number(value ?? 0), currency),
              'Total Spent',
            ]}
            contentStyle={{
              backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
              borderColor: isDark ? '#334155' : '#E2E8F0',
              borderRadius: '10px',
              fontSize: '12px',
              color: isDark ? '#F1F5F9' : '#1E293B',
            }}
          />
          <Area
            type="monotone"
            dataKey="amount"
            stroke="#356AE6"
            strokeWidth={2.2}
            fill="url(#splitmateTrendFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export const GroupComparisonChart: React.FC<
  ChartBaseProps & { data: GroupBarPoint[] }
> = ({ data, currency, isDark }) => {
  if (data.length === 0) {
    return (
      <div className="h-60 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        No group spending data available for this selection.
      </div>
    );
  }

  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: axisColor }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: axisColor }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => formatCurrency(Number(v), currency, { compact: true })}
            width={60}
          />
          <Tooltip
            formatter={(value: unknown) => [
              formatCurrency(Number(value ?? 0), currency),
              'Group Spend',
            ]}
            contentStyle={{
              backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
              borderColor: isDark ? '#334155' : '#E2E8F0',
              borderRadius: '10px',
              fontSize: '12px',
              color: isDark ? '#F1F5F9' : '#1E293B',
            }}
          />
          <Bar dataKey="amount" fill="#356AE6" radius={[6, 6, 0, 0]} maxBarSize={44} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export const MemberContributionChart: React.FC<
  ChartBaseProps & { data: MemberContributionPoint[] }
> = ({ data, currency, isDark }) => {
  if (data.length === 0) {
    return (
      <div className="h-60 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        No member contribution data available.
      </div>
    );
  }

  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: axisColor }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: axisColor }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => formatCurrency(Number(v), currency, { compact: true })}
            width={60}
          />
          <Tooltip
            formatter={(value: unknown, name: unknown) => [
              formatCurrency(Number(value ?? 0), currency),
              name === 'paid' ? 'Total Paid' : 'Expense Share',
            ]}
            contentStyle={{
              backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
              borderColor: isDark ? '#334155' : '#E2E8F0',
              borderRadius: '10px',
              fontSize: '12px',
              color: isDark ? '#F1F5F9' : '#1E293B',
            }}
          />
          <Bar dataKey="paid" name="paid" fill="#16A36A" radius={[5, 5, 0, 0]} maxBarSize={28} />
          <Bar dataKey="share" name="share" fill="#356AE6" radius={[5, 5, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
