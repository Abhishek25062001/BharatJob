import React, { useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  ListRenderItem,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandLogo } from '../../components/BrandLogo';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { AuthScreenProps } from '../../navigation/types';
import { useAuthStore } from '../../store/authStore';
import { colors, radius, shadow } from '../../theme/colors';

interface Slide {
  key: string;
  icon: string;
  color: string;
  title: string;
  body: string;
  pillIcon: string;
  pill: string;
}

const SLIDES: Slide[] = [
  {
    key: 'verified',
    icon: 'shield-checkmark',
    color: colors.primary,
    title: '100% Verified Jobs',
    body: 'Every employer is checked by our team before a job goes live. No fake listings, no joining fees.',
    pillIcon: 'checkmark-circle',
    pill: 'Employer verified',
  },
  {
    key: 'match',
    icon: 'sparkles',
    color: colors.accent,
    title: 'Jobs that match you',
    body: 'Tell us your skills, city and expected salary. We show you nearby jobs that fit your experience.',
    pillIcon: 'location',
    pill: 'Jobs within 5 km',
  },
  {
    key: 'apply',
    icon: 'flash',
    color: colors.success,
    title: 'Apply in one tap',
    body: 'Your profile works as your resume. Apply instantly, then track every application and interview here.',
    pillIcon: 'paper-plane',
    pill: 'Application sent',
  },
];

const OnboardingScreen = ({ navigation }: AuthScreenProps<'Onboarding'>) => {
  const { width } = useWindowDimensions();
  const completeOnboarding = useAuthStore((s) => s.completeOnboarding);

  const listRef = useRef<FlatList<Slide>>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const indexRef = useRef(0);
  const [index, setIndex] = useState(0);
  const [listHeight, setListHeight] = useState(0);

  const isLast = index === SLIDES.length - 1;

  const onScroll = Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
    useNativeDriver: false,
    listener: (e: { nativeEvent: { contentOffset: { x: number } } }) => {
      const next = Math.round(e.nativeEvent.contentOffset.x / width);
      if (next !== indexRef.current && next >= 0 && next < SLIDES.length) {
        indexRef.current = next;
        setIndex(next);
      }
    },
  });

  const finish = () => {
    completeOnboarding();
    navigation.replace('SignIn');
  };

  const handleNext = () => {
    if (isLast) {
      finish();
      return;
    }
    listRef.current?.scrollToIndex({ index: index + 1, animated: true });
  };

  const renderItem: ListRenderItem<Slide> = ({ item }) => (
    <View style={[styles.slide, { width, height: listHeight || undefined }]}>
      <View style={styles.art}>
        <View style={[styles.ringOuter, { backgroundColor: item.color + '12' }]}>
          <View style={[styles.ringInner, { backgroundColor: item.color + '22' }]}>
            <View style={[styles.iconDisc, { backgroundColor: item.color }]}>
              <Icon name={item.icon} size={52} color={colors.white} />
            </View>
          </View>
        </View>
        <View style={styles.pill}>
          <Icon name={item.pillIcon} size={16} color={item.color} />
          <Text style={styles.pillText}>{item.pill}</Text>
        </View>
      </View>

      <Text style={styles.title}>{item.title}</Text>
      <Text style={styles.body}>{item.body}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <BrandLogo size={30} showWordmark layout="horizontal" wordmarkSize={18} />
        <TouchableOpacity
          onPress={finish}
          disabled={isLast}
          style={[styles.skip, isLast && styles.hidden]}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
        >
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(s) => s.key}
        renderItem={renderItem}
        extraData={listHeight}
        horizontal
        pagingEnabled
        scrollEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onLayout={(e) => setListHeight(e.nativeEvent.layout.height)}
        style={styles.list}
      />

      <View style={styles.bottom}>
        <View style={styles.dots}>
          {SLIDES.map((s, i) => {
            const inputRange = [(i - 1) * width, i * width, (i + 1) * width];
            const dotWidth = scrollX.interpolate({
              inputRange,
              outputRange: [8, 24, 8],
              extrapolate: 'clamp',
            });
            const backgroundColor = scrollX.interpolate({
              inputRange,
              outputRange: [colors.border, colors.primary, colors.border],
              extrapolate: 'clamp',
            });
            return (
              <Animated.View
                key={s.key}
                style={[styles.dot, { width: dotWidth, backgroundColor }]}
              />
            );
          })}
        </View>

        <Button
          title={isLast ? 'Get started' : 'Next'}
          onPress={handleNext}
          fullWidth
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
  },
  skip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.grayLight,
  },
  hidden: {
    opacity: 0,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.darkSecondary,
  },
  list: {
    flex: 1,
  },
  slide: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  art: {
    alignItems: 'center',
    marginBottom: 44,
  },
  ringOuter: {
    width: 240,
    height: 240,
    borderRadius: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringInner: {
    width: 172,
    height: 172,
    borderRadius: 86,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconDisc: {
    width: 108,
    height: 108,
    borderRadius: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    position: 'absolute',
    bottom: -14,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    ...shadow.raised,
  },
  pillText: {
    marginLeft: 6,
    fontSize: 13,
    fontWeight: '700',
    color: colors.dark,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.dark,
    textAlign: 'center',
  },
  body: {
    fontSize: 15,
    color: colors.gray,
    textAlign: 'center',
    lineHeight: 22,
    marginTop: 10,
    maxWidth: 320,
  },
  bottom: {
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  dot: {
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
});

export default OnboardingScreen;
