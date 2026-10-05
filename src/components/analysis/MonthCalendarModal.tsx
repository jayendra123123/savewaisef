import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Pressable
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';

const MONTH_NAMES = [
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
  'December'
];

interface MonthCalendarModalProps {
  visible: boolean;
  selectedMonth: string; // 'YYYY-MM'
  onSelectMonth: (monthYear: string) => void;
  onClose: () => void;
}

export const MonthCalendarModal: React.FC<MonthCalendarModalProps> = ({
  visible,
  selectedMonth,
  onSelectMonth,
  onClose
}) => {
  const now = new Date();
  const currentRealYear = now.getFullYear();
  const currentRealMonthIdx = now.getMonth(); // 0-indexed

  const [selectedYearStr, selectedMonthStr] = selectedMonth.split('-');
  const [viewYear, setViewYear] = useState<number>(
    parseInt(selectedYearStr, 10) || currentRealYear
  );

  const selectedMonthNum = parseInt(selectedMonthStr, 10);

  const handlePrevYear = () => {
    setViewYear((prev) => prev - 1);
  };

  const handleNextYear = () => {
    if (viewYear < currentRealYear) {
      setViewYear((prev) => prev + 1);
    }
  };

  const handleSelectMonth = (monthIndex: number) => {
    // 0-indexed to 1-indexed
    const mStr = String(monthIndex + 1).padStart(2, '0');
    const newMonthYear = `${viewYear}-${mStr}`;
    onSelectMonth(newMonthYear);
    onClose();
  };

  const handleJumpToCurrent = () => {
    const curMonthStr = String(currentRealMonthIdx + 1).padStart(2, '0');
    onSelectMonth(`${currentRealYear}-${curMonthStr}`);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={styles.headerTitleRow}>
              <View style={styles.calendarIconBox}>
                <Ionicons name="calendar" size={18} color={Colors.purple.light} />
              </View>
              <Text style={styles.modalTitle}>Select Analysis Month</Text>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              activeOpacity={0.7}
            >
              <Ionicons name="close" size={20} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Year Navigator */}
          <View style={styles.yearRow}>
            <TouchableOpacity
              onPress={handlePrevYear}
              style={styles.yearNavBtn}
              activeOpacity={0.7}
            >
              <Ionicons name="chevron-back" size={18} color={Colors.textPrimary} />
            </TouchableOpacity>

            <Text style={styles.yearLabel}>{viewYear}</Text>

            <TouchableOpacity
              onPress={handleNextYear}
              disabled={viewYear >= currentRealYear}
              style={[
                styles.yearNavBtn,
                viewYear >= currentRealYear && styles.navBtnDisabled
              ]}
              activeOpacity={0.7}
            >
              <Ionicons
                name="chevron-forward"
                size={18}
                color={viewYear >= currentRealYear ? Colors.textMuted : Colors.textPrimary}
              />
            </TouchableOpacity>
          </View>

          {/* 12 Months Grid */}
          <View style={styles.monthsGrid}>
            {MONTH_NAMES.map((mName, idx) => {
              const isFuture =
                viewYear === currentRealYear && idx > currentRealMonthIdx;
              const isSelected =
                viewYear === parseInt(selectedYearStr, 10) &&
                idx + 1 === selectedMonthNum;
              const isCurrent =
                viewYear === currentRealYear && idx === currentRealMonthIdx;

              return (
                <TouchableOpacity
                  key={mName}
                  disabled={isFuture}
                  onPress={() => handleSelectMonth(idx)}
                  activeOpacity={0.7}
                  style={[
                    styles.monthCell,
                    isSelected && styles.monthCellSelected,
                    isFuture && styles.monthCellDisabled,
                    isCurrent && !isSelected && styles.monthCellCurrent
                  ]}
                >
                  <Text
                    style={[
                      styles.monthCellText,
                      isSelected && styles.monthCellTextSelected,
                      isFuture && styles.monthCellTextDisabled,
                      isCurrent && !isSelected && styles.monthCellTextCurrent
                    ]}
                  >
                    {mName.substring(0, 3)}
                  </Text>
                  {isCurrent && !isSelected && <View style={styles.currentDot} />}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Jump to Current Month Button */}
          <TouchableOpacity
            style={styles.jumpBtn}
            onPress={handleJumpToCurrent}
            activeOpacity={0.8}
          >
            <Ionicons name="today-outline" size={16} color="#FFFFFF" />
            <Text style={styles.jumpBtnText}>Current Month ({MONTH_NAMES[currentRealMonthIdx].substring(0, 3)} {currentRealYear})</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 15, 0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#0F1628',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.5,
    shadowRadius: 24,
    elevation: 24
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  calendarIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  closeBtn: {
    padding: 6,
    borderRadius: 8
  },
  yearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 14,
    paddingHorizontal: 8,
    paddingVertical: 6,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)'
  },
  yearNavBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center'
  },
  navBtnDisabled: {
    opacity: 0.3
  },
  yearLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: 0.5
  },
  monthsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
    marginBottom: 16
  },
  monthCell: {
    width: '31%',
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    position: 'relative'
  },
  monthCellSelected: {
    backgroundColor: Colors.purple.primary,
    borderColor: Colors.purple.light
  },
  monthCellCurrent: {
    borderColor: Colors.blue.primary,
    backgroundColor: 'rgba(59, 130, 246, 0.12)'
  },
  monthCellDisabled: {
    opacity: 0.25
  },
  monthCellText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94A3B8'
  },
  monthCellTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700'
  },
  monthCellTextCurrent: {
    color: Colors.blue.light,
    fontWeight: '700'
  },
  monthCellTextDisabled: {
    color: '#64748B'
  },
  currentDot: {
    position: 'absolute',
    bottom: 4,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.blue.primary
  },
  jumpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    borderWidth: 1,
    borderColor: Colors.purple.border,
    borderRadius: 12,
    paddingVertical: 10
  },
  jumpBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#FFFFFF'
  }
});
