import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandLogo } from '../../components/BrandLogo';
import { Icon } from '../../components/Icon';
import { colors } from '../../theme/colors';

/**
 * Shown by RootNavigator (outside the NavigationContainer) while the store
 * hydrates, so it must not use any navigation hooks.
 */
const SplashScreen = () => {
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.82)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textOffset = useRef(new Animated.Value(10)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 6,
          tension: 70,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 380,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(textOffset, {
          toValue: 0,
          duration: 380,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [logoOpacity, logoScale, textOpacity, textOffset]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      <View style={styles.center}>
        <Animated.View style={{ opacity: logoOpacity, transform: [{ scale: logoScale }] }}>
          <BrandLogo size={96} showWordmark wordmarkSize={36} />
        </Animated.View>

        <Animated.View
          style={[
            styles.copy,
            { opacity: textOpacity, transform: [{ translateY: textOffset }] },
          ]}
        >
          <Text style={styles.tagline}>Sahi Job, Sahi Waqt Par</Text>
          <Text style={styles.subtitle}>India's trusted app for local & verified jobs</Text>
          <ActivityIndicator style={styles.loader} color={colors.primary} />
        </Animated.View>
      </View>

      <Animated.View style={[styles.footer, { opacity: textOpacity }]}>
        <View style={styles.verifiedRow}>
          <Icon name="shield-checkmark" size={16} color={colors.success} />
          <Text style={styles.verifiedText}>100% VERIFIED EMPLOYERS</Text>
        </View>
        <View style={styles.madeRow}>
          <View style={[styles.stripe, styles.saffron]} />
          <View style={[styles.stripe, styles.white]} />
          <View style={[styles.stripe, styles.green]} />
          <Text style={styles.madeText}>Made for Bharat</Text>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  copy: {
    alignItems: 'center',
    marginTop: 20,
  },
  tagline: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.darkSecondary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: colors.gray,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
  loader: {
    marginTop: 32,
  },
  footer: {
    alignItems: 'center',
    paddingBottom: 20,
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successLight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  verifiedText: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: colors.success,
  },
  madeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
  },
  stripe: {
    width: 10,
    height: 3,
    borderRadius: 2,
    marginRight: 2,
  },
  saffron: {
    backgroundColor: '#FF9933',
  },
  white: {
    backgroundColor: colors.border,
  },
  green: {
    backgroundColor: '#138808',
  },
  madeText: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: '600',
    color: colors.grayMedium,
  },
});

export default SplashScreen;
