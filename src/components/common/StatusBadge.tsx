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
          bg: '#FEF2F2',
          color: '#DC2626',
          border: '#FECACA'
        };
      case 'NEAR_LIMIT':
        return {
          label: 'NEAR LIMIT',
          bg: '#FFFBEB',
          color: '#D97706',
          border: '#FDE68A'
        };
      default:
        return {
          label: 'SAFE',
          bg: '#F0FDF4',
          color: '#059669',
          border: '#BBF7D0'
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
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1.2,
    alignSelf: 'flex-start'
  },
  text: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5
  }
});
