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
  size = 18
}) => {
  const getIconConfig = () => {
    switch (category) {
      case 'Food':
        return { name: 'restaurant-outline' as const, color: '#38BDF8', bg: 'rgba(56, 189, 248, 0.12)' };
      case 'Home':
        return { name: 'home-outline' as const, color: Colors.blue.primary, bg: Colors.blue.muted };
      case 'Transport':
        return { name: 'car-outline' as const, color: '#60A5FA', bg: 'rgba(96, 165, 250, 0.12)' };
      case 'Shopping':
        return { name: 'bag-handle-outline' as const, color: Colors.purple.primary, bg: Colors.purple.muted };
      case 'Bills':
        return { name: 'receipt-outline' as const, color: '#A78BFA', bg: 'rgba(167, 139, 250, 0.12)' };
      case 'Education':
        return { name: 'school-outline' as const, color: Colors.green.light, bg: Colors.green.muted };
      case 'Health':
        return { name: 'fitness-outline' as const, color: '#F43F5E', bg: 'rgba(244, 63, 94, 0.12)' };
      case 'Gold / Investment':
        return { name: 'trending-up-outline' as const, color: Colors.green.primary, bg: Colors.green.muted };
      case 'Entertainment':
        return { name: 'film-outline' as const, color: '#C084FC', bg: 'rgba(192, 132, 252, 0.12)' };
      case 'Daily Expenses':
        return { name: 'wallet-outline' as const, color: Colors.blue.light, bg: Colors.blue.muted };
      default:
        return { name: 'ellipsis-horizontal-outline' as const, color: Colors.textSecondary, bg: 'rgba(255, 255, 255, 0.08)' };
    }
  };

  const config = getIconConfig();
  const boxSize = size * 2.1;

  return (
    <View
      style={[
        styles.container,
        {
          width: boxSize,
          height: boxSize,
          borderRadius: 12,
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
