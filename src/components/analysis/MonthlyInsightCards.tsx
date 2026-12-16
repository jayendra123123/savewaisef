import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { InsightCardItem } from '../../types';

interface MonthlyInsightCardsProps {
  cards: InsightCardItem[];
}

export const MonthlyInsightCards: React.FC<MonthlyInsightCardsProps> = ({
  cards
}) => {
  if (!cards || cards.length === 0) return null;

  const getIconAndColor = (type: InsightCardItem['type'], status: InsightCardItem['status']) => {
    switch (type) {
      case 'SPENDING':
        return {
          icon: status === 'POSITIVE' ? 'trending-down' : 'trending-up',
          color: status === 'POSITIVE' ? Colors.green.primary : Colors.statusNearLimit,
          bgColor: status === 'POSITIVE' ? Colors.green.muted : 'rgba(245, 158, 11, 0.12)'
        };
      case 'CATEGORY':
        return {
          icon: 'pie-chart',
          color: Colors.blue.primary,
          bgColor: Colors.blue.muted
        };
      case 'IMPROVEMENT':
        return {
          icon: 'sparkles',
          color: Colors.green.primary,
          bgColor: Colors.green.muted
        };
      case 'SAVINGS':
        return {
          icon: status === 'POSITIVE' ? 'trophy' : 'alert-circle',
          color: status === 'POSITIVE' ? Colors.purple.primary : Colors.statusNearLimit,
          bgColor: status === 'POSITIVE' ? Colors.purple.muted : 'rgba(245, 158, 11, 0.12)'
        };
      case 'BUDGET':
        return {
          icon: status === 'POSITIVE' ? 'shield-checkmark' : 'alert-circle',
          color: status === 'POSITIVE' ? Colors.green.primary : Colors.statusOverBudget,
          bgColor: status === 'POSITIVE' ? Colors.green.muted : 'rgba(239, 68, 68, 0.12)'
        };
      default:
        return {
          icon: 'information-circle',
          color: Colors.blue.primary,
          bgColor: Colors.blue.muted
        };
    }
  };

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContainer}
    >
      {cards.map((card) => {
        const { icon, color, bgColor } = getIconAndColor(card.type, card.status);

        return (
          <View key={card.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconBox, { backgroundColor: bgColor }]}>
                <Ionicons name={icon as any} size={15} color={color} />
              </View>
              <Text style={styles.cardTitle}>{card.title}</Text>
            </View>
            <Text style={styles.cardMessage} numberOfLines={3}>
              {card.message}
            </Text>
          </View>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContainer: {
    paddingRight: 16,
    gap: 10
  },
  card: {
    width: 220,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: 14,
    justifyContent: 'space-between',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8
  },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center'
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  cardMessage: {
    fontSize: 11.5,
    lineHeight: 16,
    color: Colors.textSecondary
  }
});
