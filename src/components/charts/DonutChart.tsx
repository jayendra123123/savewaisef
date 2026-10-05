import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { G, Circle } from 'react-native-svg';
import { Colors } from '../../theme/colors';

interface Slice {
  category: string;
  percentage: number;
  amount: number;
  color?: string;
}

interface DonutChartProps {
  data: Slice[];
  size?: number;
  strokeWidth?: number;
  centerLabel?: string;
  centerValue?: string;
}

// Consistent Purple, Green, Blue palette
const PALETTE = [
  '#8B5CF6', // Royal Purple
  '#10B981', // Emerald Green
  '#3B82F6', // Electric Blue
  '#A78BFA', // Light Purple
  '#34D399', // Mint Green
  '#60A5FA', // Sky Blue
  '#C084FC', // Lavender
  '#059669', // Forest Green
  '#2563EB', // Deep Blue
  '#64748B'  // Slate
];

export const DonutChart: React.FC<DonutChartProps> = ({
  data,
  size = 180,
  strokeWidth = 20,
  centerLabel,
  centerValue
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  let accumulatedAngle = 0;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <G rotation="-90" origin={`${center}, ${center}`}>
          {/* Base track */}
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke="rgba(255, 255, 255, 0.05)"
            strokeWidth={strokeWidth}
            fill="transparent"
          />

          {data.map((item, index) => {
            const strokeDashoffset =
              circumference - (circumference * item.percentage) / 100;
            const angle = (accumulatedAngle * 360) / 100;
            accumulatedAngle += item.percentage;
            const sliceColor = item.color || PALETTE[index % PALETTE.length];

            return (
              <Circle
                key={`slice-${item.category}-${index}`}
                cx={center}
                cy={center}
                r={radius}
                stroke={sliceColor}
                strokeWidth={strokeWidth}
                strokeDasharray={`${circumference} ${circumference}`}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="transparent"
                origin={`${center}, ${center}`}
                rotation={angle}
              />
            );
          })}
        </G>
      </Svg>

      <View style={styles.centerTextContainer}>
        {centerLabel && <Text style={styles.centerLabel}>{centerLabel}</Text>}
        {centerValue && <Text style={styles.centerValue}>{centerValue}</Text>}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center'
  },
  centerTextContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center'
  },
  centerLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase'
  },
  centerValue: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 2
  }
});
