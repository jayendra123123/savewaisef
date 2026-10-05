import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../../theme/colors';

interface StatusBadgeProps {
  status: 'SAFE' | 'NEAR_LIMIT' | 'OVER_BUDGET';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const getBadgeConfig = () => {
    switch (status) {
      case 'OVER_BUDGET':
        return {
          label: 'OVER BUDGET',
          bg: 'rgba(239, 68, 68, 0.15)',
          color: Colors.statusOverBudget,
          border: 'rgba(239, 68, 68, 0.4)'
        };
      case 'NEAR_LIMIT':
        return {
          label: 'NEAR LIMIT',
          bg: 'rgba(245, 158, 11, 0.15)',
          color: Colors.statusNearLimit,
          border: 'rgba(245, 158, 11, 0.4)'
        };
      default:
        return {
          label: 'SAFE',
          bg: 'rgba(16, 185, 129, 0.15)',
          color: Colors.statusSafe,
          border: 'rgba(16, 185, 129, 0.4)'
        };
    }
  };

  const config = getBadgeConfig();

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: config.bg, borderColor: config.border }
      ]}
    >
      <Text style={[styles.text, { color: config.color }]}>{config.label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    alignSelf: 'flex-start'
  },
  text: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5
  }
});
