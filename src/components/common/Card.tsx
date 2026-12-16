import React from 'react';
import { View, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { Colors } from '../../theme/colors';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: 'default' | 'purple' | 'green' | 'blue' | 'elevated';
}

export const Card: React.FC<CardProps> = ({ children, style, variant = 'default' }) => {
  const getVariantStyle = () => {
    switch (variant) {
      case 'purple':
        return styles.purpleCard;
      case 'green':
        return styles.greenCard;
      case 'blue':
        return styles.blueCard;
      case 'elevated':
        return styles.elevatedCard;
      default:
        return styles.defaultCard;
    }
  };

  return <View style={[styles.card, getVariantStyle(), style]}>{children}</View>;
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    padding: 20,
    marginVertical: 8,
    borderWidth: 1.5,
    shadowColor: '#475569',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3
  },
  defaultCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0'
  },
  elevatedCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#CBD5E1',
    shadowColor: '#334155',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 5
  },
  purpleCard: {
    backgroundColor: '#FAF5FF',
    borderColor: '#E9D5FF'
  },
  greenCard: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0'
  },
  blueCard: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE'
  }
});
