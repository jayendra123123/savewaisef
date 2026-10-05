import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors } from '../../theme/colors';
import { SpendingTrendItem } from '../../types';
import { formatCurrency } from '../../utils/formatters';

interface MonthlyTrendChartProps {
  trends: SpendingTrendItem[];
  currency: string;
}

type RangeOption = 3 | 6 | 12;

export const MonthlyTrendChart: React.FC<MonthlyTrendChartProps> = ({
  trends,
  currency
}) => {
  const [range, setRange] = useState<RangeOption>(6);

  // Take the last N months from trends
  const visibleData = trends.slice(-range);
  const maxExpense = Math.max(...visibleData.map((d) => d.totalExpenses), 1000);

  return (
    <View style={styles.container}>
      {/* Range Filter Buttons */}
      <View style={styles.filterRow}>
        {([3, 6, 12] as RangeOption[]).map((opt) => (
          <TouchableOpacity
            key={opt}
            onPress={() => setRange(opt)}
            activeOpacity={0.7}
            style={[
              styles.filterBtn,
              range === opt && styles.filterBtnActive
            ]}
          >
            <Text
              style={[
                styles.filterText,
                range === opt && styles.filterTextActive
              ]}
            >
              {opt} Months
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Bar Chart Display */}
      <View style={styles.chartWrapper}>
        <View style={styles.barsContainer}>
          {visibleData.map((item) => {
            const barHeightPct = Math.max(
              (item.totalExpenses / maxExpense) * 100,
              4
            );
            const isHighest = item.totalExpenses === maxExpense && item.totalExpenses > 0;

            return (
              <View key={item.month} style={styles.barCol}>
                <Text style={styles.barAmountText} numberOfLines={1}>
                  {item.totalExpenses > 0
                    ? item.totalExpenses >= 10000
                      ? `${Math.round(item.totalExpenses / 1000)}k`
                      : item.totalExpenses.toLocaleString()
                    : '-'}
                </Text>

                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      { height: `${barHeightPct}%` },
                      isHighest ? styles.barFillHighest : styles.barFillNormal
                    ]}
                  />
                </View>

                <Text style={styles.barLabelText} numberOfLines={1}>
                  {item.label.split(' ')[0]}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%'
  },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 6,
    marginBottom: 16
  },
  filterBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)'
  },
  filterBtnActive: {
    backgroundColor: Colors.blue.muted,
    borderColor: Colors.blue.border
  },
  filterText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B'
  },
  filterTextActive: {
    color: Colors.blue.light,
    fontWeight: '700'
  },
  chartWrapper: {
    height: 160,
    justifyContent: 'flex-end'
  },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 150
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
    paddingHorizontal: 2
  },
  barAmountText: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#94A3B8',
    marginBottom: 4
  },
  barTrack: {
    width: '70%',
    maxWidth: 24,
    height: 100,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 6,
    justifyContent: 'flex-end',
    overflow: 'hidden'
  },
  barFill: {
    width: '100%',
    borderRadius: 6
  },
  barFillNormal: {
    backgroundColor: Colors.blue.primary
  },
  barFillHighest: {
    backgroundColor: Colors.purple.primary,
    borderWidth: 1,
    borderColor: Colors.purple.light
  },
  barLabelText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 6
  }
});
