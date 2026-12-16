# BharatJobs 🇮🇳

**Sahi Job, Sahi Waqt Par.** BharatJobs is a React Native app that connects India's frontline workforce (delivery partners, drivers, store staff, telecallers, nurses, technicians and office staff) with verified local jobs.

Pick a language, sign in with your phone number, see jobs matched to your skills, apply in one tap and follow every application to the interview.

> **Demo build.** The app runs entirely on built-in demo data. There is no server yet: companies, recruiters, people and jobs are fictional, the OTP is always `1234`, and a simulated recruiter reacts to your applications and messages. Everything you do is saved on the device.

---

## ✨ Features

| Area | What works |
|---|---|
| **Onboarding** | Language picker (8 Indian languages), 3-slide intro, phone sign-in with a 4-digit OTP, quick profile setup with live profile strength. Google / email buttons sign in with a sample profile. |
| **Home** | Time-of-day greeting, search, category chips, upcoming-interview card, best matches with a match score, jobs within 5 km, top categories with live counts. |
| **Search** | Keyword + location search, 7 filters (category, city, minimum salary, job type, shift, experience, verified only), 4 sort orders, removable filter chips and recent searches. |
| **Job details** | Salary up front, key facts, skill match (what you have vs. what's missing), requirements, benefits, recruiter, similar jobs, save and share. |
| **Apply** | Profile and resume snapshot, expected salary, notice period, cover note and consent, then a success screen. |
| **Applications** | List with stage, progress and filters; per-application timeline (applied → viewed → shortlisted → interview → offer); withdraw. |
| **Interviews** | Confirm, reschedule (pick a slot), open the location in Maps, add to calendar, prep checklist, cancel. |
| **Messages** | Recruiter chats with date separators, read ticks, typing indicator, quick replies and one-tap resume sharing. |
| **Notifications** | Filter by type, mark all read, and every notification opens the right screen. |
| **Profile** | Public profile, edit profile, Aadhaar verification (simulated), resume builder, settings (language, alerts, privacy), help & FAQ, terms and privacy. |

---

## 🛠️ Tech stack

- **React Native 0.84** (New Architecture), **React 19**, **TypeScript**
- **React Navigation 7**: native stack + bottom tabs, typed routes
- **Zustand 5** with `persist` + **AsyncStorage** for on-device state
- **react-native-vector-icons** (Ionicons), **react-native-safe-area-context**, **react-native-gesture-handler**

---

## 📁 Project structure

```
app/
├── components/     # Button, Header, JobCard, Avatar + CompanyLogo, Icon, EmptyState, BrandLogo
├── data/           # Demo catalogue (jobs, recruiters, categories) and seed data
├── navigation/     # Root stack, auth stack, bottom tabs, route types
├── screens/
│   ├── auth/       # Splash, language, onboarding, sign-in, OTP, profile setup
│   ├── jobs/       # Job details, apply
│   └── main/       # Tabs and their detail screens
├── store/          # Zustand stores: auth, jobs, inbox, notifications
├── theme/          # Colours, radius, shadows, typography, spacing
├── types/          # Shared TypeScript types
└── utils/          # Formatting, search + match scoring
```

How the pieces fit:

- **Screens** read from the stores with selectors and never hold copies of shared data.
- **Stores** (`app/store`) own all state and persist the user's data (saved jobs, applications, interviews, chats, notifications, settings) to AsyncStorage. Signing out resets them to the demo seed.
- **Search and matching** (`app/utils/jobSearch.ts`) are plain functions shared by Home, Search and the category pages, so every screen ranks jobs the same way.
- **Navigation**: every detail screen is a sibling of the tab navigator in the root stack, so any screen (or a notification) can open a job, an application, an interview or a chat directly.

To connect a real backend later, replace the store actions (`requestOtp`, `verifyOtp`, `applyToJob`, `sendMessage`, …) with API calls; the screens don't need to change.

---

## 🚀 Getting started

### Prerequisites

- Node.js 22.11 or newer
- Xcode 16+ and CocoaPods (iOS), Android Studio and a JDK (Android)
- The [React Native environment setup](https://reactnative.dev/docs/set-up-your-environment)

### Install

```bash
git clone https://github.com/Abhishek25062001/BharatJob.git
cd BharatJob
npm install
cd ios && pod install && cd ..
```

If `pod install` fails with `Unicode Normalization not appropriate for ASCII-8BIT`, run it with a UTF-8 locale:

```bash
cd ios && LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 pod install && cd ..
```

### Run

```bash
npm start          # Metro
npm run ios        # iPhone simulator
npm run android    # Android emulator or device
```

**Xcode 26:** if a build fails in a `[CP-User]` script phase, turn off *User Script Sandboxing* for the build (`ENABLE_USER_SCRIPT_SANDBOXING=NO`).

### Try it

1. Pick a language and go through the intro.
2. Enter any valid mobile number (10 digits, starting 6–9) and use OTP **1234**.
3. Save the pre-filled profile, open a job and apply. Within a few seconds the recruiter "views" it and then messages you.

---

## 📝 License

MIT
