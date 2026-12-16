import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { BrandLogo } from '../../components/BrandLogo';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { AppNavigation, AuthScreenProps } from '../../navigation/types';
import { useAuthStore } from '../../store/authStore';
import { colors, radius } from '../../theme/colors';
import { LanguageCode } from '../../types';

interface Language {
  code: LanguageCode;
  name: string;
  nativeName: string;
}

export const LANGUAGES: Language[] = [
  { code: 'hi', name: 'Hindi', nativeName: 'हिंदी' },
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം' },
];

const LanguageSelectionScreen = ({ navigation }: AuthScreenProps<'LanguageSelection'>) => {
  const appNavigation = useNavigation<AppNavigation>();
  const storedLanguage = useAuthStore((s) => s.language);
  const hasSeenOnboarding = useAuthStore((s) => s.hasSeenOnboarding);
  const setLanguage = useAuthStore((s) => s.setLanguage);

  const [selected, setSelected] = useState<LanguageCode>(storedLanguage ?? 'en');

  const handleContinue = () => {
    setLanguage(selected);
    const target = hasSeenOnboarding ? 'SignIn' : 'Onboarding';
    // Coming from "Change language" on Sign In: go back instead of stacking a copy.
    const inStack = navigation.getState().routes.some((r) => r.name === target);
    if (inStack) {
      navigation.popTo(target);
    } else {
      navigation.navigate(target);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <BrandLogo size={60} />
          <Text style={styles.title}>Choose your language</Text>
          <Text style={styles.titleHindi}>अपनी भाषा चुनें</Text>
          <Text style={styles.description}>
            Pick the language you are most comfortable with to get started on BharatJobs.
          </Text>
        </View>

        <View style={styles.grid}>
          {LANGUAGES.map((lang) => {
            const isSelected = lang.code === selected;
            return (
              <TouchableOpacity
                key={lang.code}
                style={[styles.card, isSelected && styles.cardSelected]}
                onPress={() => setSelected(lang.code)}
                activeOpacity={0.8}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={lang.name}
              >
                <View style={styles.cardTop}>
                  <Text
                    style={[styles.nativeName, isSelected && styles.nativeNameSelected]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {lang.nativeName}
                  </Text>
                  <Icon
                    name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                    size={22}
                    color={isSelected ? colors.primary : colors.border}
                  />
                </View>
                <Text style={[styles.englishName, isSelected && styles.englishNameSelected]}>
                  {lang.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.note}>
          <Icon name="information-circle-outline" size={16} color={colors.gray} />
          <Text style={styles.noteText}>You can change this later in Settings</Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button title="Continue" onPress={handleContinue} fullWidth />
        <Text style={styles.terms}>
          By continuing, you agree to our{' '}
          <Text style={styles.link} onPress={() => appNavigation.navigate('TermsOfService')}>
            Terms of Service
          </Text>{' '}
          and{' '}
          <Text style={styles.link} onPress={() => appNavigation.navigate('PrivacyPolicy')}>
            Privacy Policy
          </Text>
          .
        </Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 16,
  },
  hero: {
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.dark,
    marginTop: 22,
    textAlign: 'center',
  },
  titleHindi: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.primary,
    marginTop: 4,
  },
  description: {
    fontSize: 14,
    color: colors.gray,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 10,
    maxWidth: 300,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  card: {
    width: '48.2%',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  cardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nativeName: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
    color: colors.dark,
    marginRight: 6,
  },
  nativeNameSelected: {
    color: colors.primary,
  },
  englishName: {
    fontSize: 13,
    color: colors.gray,
    marginTop: 4,
  },
  englishNameSelected: {
    color: colors.primaryDark,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  noteText: {
    marginLeft: 6,
    fontSize: 13,
    color: colors.gray,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.white,
  },
  terms: {
    fontSize: 12,
    color: colors.gray,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 12,
  },
  link: {
    color: colors.primary,
    fontWeight: '600',
  },
});

export default LanguageSelectionScreen;
