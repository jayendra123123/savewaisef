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
            <Ionicons name="chevron-back" size={18} color={Colors.textPrimary} />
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
              size={15}
              color={!isCurrentMonth ? Colors.blue.light : Colors.purple.light}
            />
            <Text style={styles.monthTitleText}>
              {isAllTime ? 'All Time' : monthLabel}
            </Text>
            <Ionicons name="chevron-down" size={13} color="#94A3B8" />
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
              size={18}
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
    backgroundColor: '#0F1628',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 8,
    paddingVertical: 6,
    marginBottom: 14
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  monthNavGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  monthNavBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  monthNavBtnDisabled: {
    opacity: 0.3
  },
  monthTitleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.28)'
  },
  monthTitleBoxPast: {
    backgroundColor: 'rgba(59, 130, 246, 0.12)',
    borderColor: 'rgba(59, 130, 246, 0.28)'
  },
  monthTitleText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  allTimeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)'
  },
  allTimeBtnActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    borderColor: Colors.purple.primary
  },
  allTimeBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary
  },
  allTimeBtnTextActive: {
    color: Colors.purple.light,
    fontWeight: '700'
  }
});
