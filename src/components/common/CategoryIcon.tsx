import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ExpenseCategory } from '../../types';
import { Colors } from '../../theme/colors';

interface CategoryIconProps {
  category: ExpenseCategory | string;
  size?: number;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  category,
  size = 22
}) => {
  const getIconConfig = () => {
    switch (category) {
      case 'Food':
        return { name: 'restaurant-outline' as const, color: '#0284C7', bg: '#E0F2FE' };
      case 'Home':
        return { name: 'home-outline' as const, color: Colors.blue.primary, bg: Colors.blue.muted };
      case 'Transport':
        return { name: 'car-outline' as const, color: '#2563EB', bg: '#EFF6FF' };
      case 'Shopping':
        return { name: 'bag-handle-outline' as const, color: Colors.purple.primary, bg: Colors.purple.muted };
      case 'Bills':
        return { name: 'receipt-outline' as const, color: '#7C3AED', bg: '#F5F3FF' };
      case 'Education':
        return { name: 'school-outline' as const, color: Colors.green.primary, bg: Colors.green.muted };
      case 'Health':
        return { name: 'fitness-outline' as const, color: '#E11D48', bg: '#FFE4E6' };
      case 'Gold / Investment':
        return { name: 'trending-up-outline' as const, color: '#D97706', bg: '#FEF3C7' };
      case 'Entertainment':
        return { name: 'film-outline' as const, color: '#9333EA', bg: '#FAF5FF' };
      case 'Daily Expenses':
        return { name: 'wallet-outline' as const, color: Colors.blue.primary, bg: Colors.blue.muted };
      default:
        return { name: 'ellipsis-horizontal-outline' as const, color: Colors.textSecondary, bg: '#F1F5F9' };
    }
  };

  const config = getIconConfig();
  const boxSize = Math.max(44, Math.round(size * 2.0));

  return (
    <View
      style={[
        styles.container,
        {
          width: boxSize,
          height: boxSize,
          borderRadius: 14,
          backgroundColor: config.bg
        }
      ]}
    >
      <Ionicons name={config.name} size={size} color={config.color} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)'
  }
});
