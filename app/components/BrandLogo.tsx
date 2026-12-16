import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors } from '../theme/colors';
import { Icon } from './Icon';

interface BrandLogoProps {
  /** Width/height of the logo tile in points */
  size?: number;
  /** Show the "BharatJobs" wordmark next to / below the tile */
  showWordmark?: boolean;
  /** Font size of the wordmark (defaults relative to the tile size) */
  wordmarkSize?: number;
  /** Wordmark below the tile (vertical) or beside it (horizontal) */
  layout?: 'vertical' | 'horizontal';
  style?: StyleProp<ViewStyle>;
}

/**
 * BharatJobs mark: a blue rounded-square tile with a briefcase and a saffron
 * "verified" badge in the corner, optionally followed by the wordmark.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 64,
  showWordmark = false,
  wordmarkSize,
  layout = 'vertical',
  style,
}) => {
  const badge = Math.round(size * 0.38);
  const horizontal = layout === 'horizontal';
  const fontSize = wordmarkSize ?? Math.round(size * (horizontal ? 0.5 : 0.42));

  return (
    <View
      style={[horizontal ? styles.row : styles.column, style]}
      accessibilityRole="image"
      accessibilityLabel="BharatJobs"
    >
      <View style={{ width: size, height: size }}>
        <View
          style={[
            styles.tile,
            { width: size, height: size, borderRadius: Math.round(size * 0.28) },
          ]}
        >
          <Icon name="briefcase" size={Math.round(size * 0.5)} color={colors.white} />
        </View>
        <View
          style={[
            styles.badge,
            {
              width: badge,
              height: badge,
              borderRadius: badge / 2,
              right: -Math.round(size * 0.08),
              bottom: -Math.round(size * 0.08),
              borderWidth: Math.max(2, Math.round(size * 0.04)),
            },
          ]}
        >
          <Icon name="checkmark" size={Math.round(badge * 0.62)} color={colors.white} />
        </View>
      </View>

      {showWordmark ? (
        <Text
          style={[
            styles.wordmark,
            { fontSize, lineHeight: Math.round(fontSize * 1.2) },
            horizontal
              ? { marginLeft: Math.round(size * 0.3) }
              : { marginTop: Math.round(size * 0.28) },
          ]}
        >
          <Text style={styles.bharat}>Bharat</Text>
          <Text style={styles.jobs}>Jobs</Text>
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  column: {
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tile: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOpacity: 0.28,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  badge: {
    position: 'absolute',
    backgroundColor: colors.accent,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  bharat: {
    color: colors.dark,
  },
  jobs: {
    color: colors.primary,
  },
});

export default BrandLogo;
