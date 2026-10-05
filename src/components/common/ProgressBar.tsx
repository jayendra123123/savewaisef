import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { Colors } from '../../theme/colors';

interface ProgressBarProps {
  percentage: number;
  height?: number;
  color?: string;
  autoColorByStatus?: boolean;
  style?: ViewStyle;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  percentage,
  height = 8,
  color,
  autoColorByStatus = false,
  style
}) => {
  const clamped = Math.max(0, Math.min(100, percentage));

  let barColor = color || Colors.primary;
  if (autoColorByStatus) {
    if (percentage > 100) {
      barColor = Colors.statusOverBudget;
    } else if (percentage >= 80) {
      barColor = Colors.statusNearLimit;
    } else {
      barColor = Colors.green.primary;
    }
  }

  return (
    <View style={[styles.background, { height, borderRadius: height / 2 }, style]}>
      <View
        style={[
          styles.fill,
          {
            width: `${clamped}%`,
            height,
            backgroundColor: barColor,
            borderRadius: height / 2
          }
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  background: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    overflow: 'hidden'
  },
  fill: {
    height: '100%'
  }
});
