# 🇬🇭 Cedi Wise — Step-by-Step Setup Guide

Welcome! This guide is for someone who has never built an app before. We will take it slow.

---

## 🛠️ Phase 1: Install Your Tools
Before we start, you need two programs on your computer.

1.  **Download Node.js**:
    -   Go to [nodejs.org](https://nodejs.org/).
    -   Click the button that says **"LTS"** (it means it's safe and stable).
    -   Install it like you would install any other program (don't change any settings).
2.  **Download Visual Studio Code (VS Code)**:
    -   Go to [code.visualstudio.com](https://code.visualstudio.com/).
    -   Download and install it. This is where you will see the app's files.

---

## ☁️ Phase 2: Set Up Your Database (Supabase)
Think of this as the brain that remembers all your money information.

1.  **Create an Account**:
    -   Go to [supabase.com](https://supabase.com/) and sign up.
2.  **Create a New Project**:
    -   Give it a name (like "CediWise").
    -   Create a **Database Password** and **WRITE IT DOWN**. You will need it later.
    -   Choose the region closest to you (e.g., Frankfurt or London).
3.  **Find Your API Keys**:
    -   Once the project is ready, click the **Settings Gear** at the bottom left.
    -   Go to **API**.
    -   You will see **Project URL** and **`anon` public API Key**. Keep this page open.

---

## 📂 Phase 3: Prepare the App Folder
1.  **Open the App in VS Code**:
    -   Right-click the `cedi-wise` folder and choose **"Open with Code"**.
2.  **The Environment File**:
    -   Look for a file called `.env.example`.
    -   Right-click it and choose **Rename**. Change the name to exactly `.env`.
    -   Open the `.env` file and paste your **Supabase URL** and **Anon Key** where it says to. It should look like this:
        ```text
        EXPO_PUBLIC_SUPABASE_URL=https://whatever.supabase.co
        EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJh...
        ```

---

## 🧪 Phase 4: Run the App
Now comes the exciting part!

1.  **Open the Terminal**:
    -   In VS Code, go to the top menu: **Terminal > New Terminal**. A black box will appear at the bottom.
2.  **Install the "Building Blocks"**:
    -   Type this and press Enter: `npm install`
    -   Wait for it to finish. You only have to do this once.
3.  **Start the Engine**:
    -   Type this and press Enter: `npx expo start`
4.  **See it on Your Phone**:
    -   Download the **Expo Go** app on your iPhone or Android phone.
    -   Scan the QR code that appears on your computer screen using your phone's camera.
    -   **Magic!** The app will load on your phone.

---

## 🤖 Phase 5: Setting Up the AI (Optional but Recommended)
To make your AI coaches (Esi & Ama) smart, you need one last thing.

1.  **Get an NVIDIA API Key**:
    -   Go to [build.nvidia.com](https://build.nvidia.com/).
    -   Sign up for free and copy your **API Key**.
2.  **Put the Key in Supabase**:
    -   Go back to your Supabase website.
    -   On the left, find the icon that looks like a small cloud or terminal (called **Edge Functions**).
    -   Click on **Manage Secrets**.
    -   Click **Add Secret**. Name it `NVIDIA_API_KEY` and paste your key.

---

## ✅ You're All Set!
You have successfully deployed your very own financial app. If you get stuck, re-read the instructions or ask a developer friend for a "MoMo" worth of help! 🚀🇬🇭
