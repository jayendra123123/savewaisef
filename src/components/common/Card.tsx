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
    borderRadius: 20,
    padding: 18,
    marginVertical: 6,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4
  },
  defaultCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.surfaceBorder
  },
  elevatedCard: {
    backgroundColor: Colors.surfaceElevated,
    borderColor: Colors.surfaceBorder
  },
  purpleCard: {
    backgroundColor: 'rgba(139, 92, 246, 0.08)',
    borderColor: Colors.purpleBorder
  },
  greenCard: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderColor: Colors.greenBorder
  },
  blueCard: {
    backgroundColor: 'rgba(59, 130, 246, 0.08)',
    borderColor: Colors.blueBorder
  }
});
