import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StyleProp,
  ViewStyle
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useMonth } from '../../context/MonthContext';
import { MonthCalendarModal } from '../analysis/MonthCalendarModal';

interface MonthSelectorBarProps {
  style?: StyleProp<ViewStyle>;
  rightAction?: React.ReactNode;
  showAllTimeOption?: boolean;
  isAllTime?: boolean;
  onToggleAllTime?: (allTime: boolean) => void;
}

export const MonthSelectorBar: React.FC<MonthSelectorBarProps> = ({
  style,
  rightAction,
  showAllTimeOption = false,
  isAllTime = false,
  onToggleAllTime
}) => {
  const {
    activeMonth,
    monthLabel,
    hasFutureMonth,
    isCurrentMonth,
    goToPreviousMonth,
    goToNextMonth,
    setActiveMonth
  } = useMonth();

  const [calendarModalVisible, setCalendarModalVisible] = useState(false);

  return (
    <View style={[styles.barContainer, style]}>
      <View style={styles.navRow}>
        <View style={styles.monthNavGroup}>
          <TouchableOpacity
            onPress={() => {
              if (isAllTime && onToggleAllTime) {
                onToggleAllTime(false);
              }
              goToPreviousMonth();
            }}
            style={styles.monthNavBtn}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="chevron-back" size={20} color={Colors.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setCalendarModalVisible(true)}
            style={[
              styles.monthTitleBox,
              !isCurrentMonth && styles.monthTitleBoxPast
            ]}
            activeOpacity={0.8}
          >
            <Ionicons
              name="calendar-outline"
              size={18}
              color={!isCurrentMonth ? Colors.blue.light : Colors.purple.light}
            />
            <Text style={styles.monthTitleText}>
              {isAllTime ? 'All Time' : monthLabel}
            </Text>
            <Ionicons name="chevron-down" size={15} color="#94A3B8" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              if (isAllTime && onToggleAllTime) {
                onToggleAllTime(false);
              }
              goToNextMonth();
            }}
            disabled={!hasFutureMonth}
            style={[
              styles.monthNavBtn,
              !hasFutureMonth && styles.monthNavBtnDisabled
            ]}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name="chevron-forward"
              size={20}
              color={hasFutureMonth ? Colors.textPrimary : '#475569'}
            />
          </TouchableOpacity>
        </View>

        {showAllTimeOption && onToggleAllTime ? (
          <TouchableOpacity
            style={[
              styles.allTimeBtn,
              isAllTime && styles.allTimeBtnActive
            ]}
            onPress={() => onToggleAllTime(!isAllTime)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.allTimeBtnText,
                isAllTime && styles.allTimeBtnTextActive
              ]}
            >
              {isAllTime ? 'Month View' : 'All Time'}
            </Text>
          </TouchableOpacity>
        ) : null}

        {rightAction ? rightAction : null}
      </View>

      <MonthCalendarModal
        visible={calendarModalVisible}
        selectedMonth={activeMonth}
        onSelectMonth={(newMonth) => {
          if (isAllTime && onToggleAllTime) {
            onToggleAllTime(false);
          }
          setActiveMonth(newMonth);
        }}
        onClose={() => setCalendarModalVisible(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  barContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 16,
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  monthNavGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  monthNavBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center'
  },
  monthNavBtnDisabled: {
    opacity: 0.35
  },
  monthTitleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#FAF5FF',
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: '#E9D5FF'
  },
  monthTitleBoxPast: {
    backgroundColor: '#EFF6FF',
    borderColor: '#DBEAFE'
  },
  monthTitleText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A'
  },
  allTimeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0'
  },
  allTimeBtnActive: {
    backgroundColor: '#FAF5FF',
    borderColor: Colors.purple.primary
  },
  allTimeBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B'
  },
  allTimeBtnTextActive: {
    color: Colors.purple.primary,
    fontWeight: '700'
  }
});
