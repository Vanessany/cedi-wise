# 🇬🇭 Cedi Wise — Your Smart Money Companion

**Cedi Wise** is the all-in-one financial app built specifically for Ghanaian university students. It's not just another budget tracker; it's a game, a teacher, and a personalized AI coach designed to help you master your money.

---

## ✨ Features You'll Love

### 💰 Smart Budgeting
-   **Guilt-Free Spending**: Set your monthly allowance and let the app calculate your daily "safe-to-spend" amount.
-   **Need vs. Want**: Log your expenses and see if you're spending too much on "wants."
-   **The Guilt Check**: If you spend too much on a "want," the app checks if you feel bad about it and helps you save that money next time.

### 🎮 Financial Games & Learning
-   **The Survivorship Game**: Can you survive 30 days on a student budget? Face peer pressure, unexpected bills, and market shocks.
-   **Level Up**: Earn XP (Experience Points) for every smart money move. Rise from a "Novice" to a "Wealth Master."
-   **Streaks**: Keep your "Spending Streak" alive by staying under your daily budget. A flame icon shows your current consistency—don't let it go out!
-   **Quizzes**: Test your knowledge of Treasury Bills, MoMo interest, and Ghana's stock market.

### 🛡️ Secure Your Future
-   **Emergency Fund**: Build a safety net for when times get tough.
-   **Tithe & Giving**: Keep track of your faithful giving and see your consistency streaks.
-   **Investments**: Track your Databank funds, T-Bills, and MoMo savings all in one place.

### 🤖 AI Financial Coach (Powered by NVIDIA & Anthropic)
-   **Coach Esi & Auntie Ama**: Chat with your personalized AI coaches. They know your budget and can give you advice on whether to buy those new sneakers or save for your fees.
-   **Windfall Advice**: Got a gift? The AI helps you split it smartly between debt, savings, and fun.
-   **Intelligent Insights**: The AI analyzes your spending patterns to suggest where you can cut back.

---

## 🛠️ Tech Stack (For Developers)
-   **Frontend**: React Native with Expo (TypeScript).
-   **State**: Zustand for smooth, fast data management.
-   **Database**: Supabase (PostgreSQL) with Row Level Security.
-   **AI Infrastructure**: Supabase Edge Functions connecting to NVIDIA & Anthropic models.
-   **Themes**: Full support for Dark Mode and custom brand colors.

---

## 🚀 Quick Start for Group Members & Collaborators

### 1. Clone & Install
```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/cedi-wise.git
cd cedi-wise

# Install dependencies
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Add your Supabase URL and Anon key in `.env` (ask the project lead if you don't have these).

### 3. Run Locally
```bash
# Start the Expo development server
npx expo start -c
```
- Press `a` to open in Android Emulator
- Press `i` to open in iOS Simulator
- Press `w` to open in Web browser
- Scan the terminal QR code with the **Expo Go** app on your physical phone (both devices must be on the same Wi-Fi)

---

## 📱 Mobile Preview (Zero Setup via Expo Go)
Group members can test the app directly on their phones without setting up a development environment:
1. Download **Expo Go** on iOS (App Store) or Android (Google Play).
2. Open the published project:
   👉 [https://expo.dev/@vanieee/Cedi-Wise](https://expo.dev/@vanieee/Cedi-Wise)
3. Tap **"Open with Expo Go"** to view and test the live app!

---

## 🤝 Contributing
I welcome contributions! If you have ideas for new features or find a bug, feel free to:
1. Fork the repository.
2. Create a new branch for your feature.
3. Submit a Pull Request with a clear description of your changes.

## 📜 License
This project is licensed under the **MIT License** - see the [LICENSE](./LICENSE) file for details.

---

## 💜 Acknowledgements
This project was built with the assistance of **Antigravity**, a powerful AI coding assistant by Google DeepMind.

**Master your money today. Build your wealth tomorrow.** 🚀
