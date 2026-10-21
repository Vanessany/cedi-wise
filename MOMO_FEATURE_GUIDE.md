# 📱 Cedi Wise — MTN MoMo SMS Decoder Feature Guide
> **A Collaborative & ADHD-Friendly Guide for Group Members and Evaluators**

---

## 🎯 1. Why Did We Build This? (The Real Problem)

In Ghana, almost every university student uses **MTN Mobile Money (MoMo)** for:
- Buying waakye, fried rice, or food on campus 🍚
- Paying trotro or Bolt rides 🚌
- Buying airtime & data bundles 📱
- Sending money to classmates or receiving allowance from family 💸

### The Pain Point:
When you spend with physical cash, you see your wallet get lighter.  
With MoMo, you just dial `*170#` or tap approve. By Friday, students check their balance and wonder:
> *"Wait, where did my GH₵ 300 go?!"*

Manual expense logging apps fail because **students forget to open the app and type every purchase** (especially students with ADHD or busy academic schedules).

---

## ⚡ 2. How Cedi Wise Solves It (Cross-Platform)

While Android apps like *Sika* attempt to read SMS directly in the background, **Apple (iPhone/iOS) strictly prohibits apps from reading your SMS inbox for privacy and security.**

Cedi Wise solves this with a **unified cross-platform 1-Tap engine**:
1. When you make a transaction, MTN sends an SMS alert.
2. You copy the SMS (or tap the alert).
3. Open Cedi Wise and tap **`✨ Paste MoMo Alert`**.
4. The app **instantly decodes the message** in under 0.1 seconds, fills out all fields, and asks you to confirm with 1 tap.

```
┌────────────────────────────────────────────────────────────────────────┐
│                          HOW THE PIPELINE WORKS                        │
├────────────────────────────────────────────────────────────────────────┤
│                                                                        │
│  [ MTN MoMo SMS Alert ]                                                │
│             │                                                          │
│             ▼                                                          │
│  [ momoParser.ts ] ──► Extracts: Amount, Vendor, Fee, Balance, TxId    │
│             │          Detects: Money In vs Money Out                  │
│             ▼                                                          │
│  [ MomoImportModal.tsx ] ──► Review Card (ADHD Friendly)               │
│             │                                                          │
│             ├───► [ EXPENSE ] ──► Choose Category (Food, Transport...) │
│             │                 ──► Remember Vendor Memory               │
│             │                 ──► Exclude from Budget (Errands/Family) │
│             │                                                          │
│             └───► [ INCOME ]  ──► 🎁 Allowance / Pocket Money          │
│                               ──► ⚡ Surprise Windfall (Smart Split)    │
│                               ──► 🔄 Friend Paid Me Back               │
│                               ──► 🏧 Cash-to-MoMo Deposit              │
│                               ──► 💳 Loan Disbursed (Track Debt)       │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 📂 3. Code Architecture & Key Files

For team members working on this feature, the code is cleanly separated into 3 modular files:

| File | Purpose | Location |
| :--- | :--- | :--- |
| **`momoParser.ts`** | Core regex decoder that converts raw SMS text into clean JSON. 100% offline, zero network requests. | `src/services/momoParser.ts` |
| **`vendorCategoryService.ts`** | Saves vendor-to-category associations in phone storage so students never repeat selections. | `src/services/vendorCategoryService.ts` |
| **`MomoImportModal.tsx`** | Clean UI review sheet with 1-tap category chips, budget toggles, and income routing. | `src/components/MomoImportModal.tsx` |

---

## 💸 4. Handling Spending (Money Out)

When a student spends money, `momoParser.ts` extracts:
- **Amount**: Handles formats like `GHS30.00`, `GHS 30.00`, or `30.00 GHS`.
- **Vendor Name**: Cleans out junk words like `completed`, `successful`, `Current Balance`.
- **Fee**: Automatically separates MoMo transaction fees (e.g. `Fee charged: GHS0.50`).
- **New Balance**: Tracks remaining wallet balance.

### 🛡️ What If It's Not Part of the Daily Budget?
Sometimes a student sends money for an errand:
- *"Mummy asked me to send 50 GHS to Auntie."*
- *"I bought dinner for my roommate who is paying me back tonight."*

If this is counted as personal spending, the student's daily budget turns red and screams *“Danger!”*, creating unnecessary anxiety.  
**Solution**: The **`🛡️ Don't deduct from daily budget`** switch logs the transaction for record-keeping but **leaves the daily spending limit completely untouched!**

---

## 💰 5. Handling Receiving Money ("What if receiving money too?")

When money is received via MoMo, it can mean completely different things. Cedi Wise provides **5 dedicated options**:

### 1. 🎁 Allowance / Pocket Money
- **Example**: Parents send GH₵ 500 for the month.
- **Action**: Adds straight to the Living Budget, increasing the student's safe daily spending allowance.

### 2. ⚡ Surprise Windfall
- **Example**: An uncle sends an unexpected GH₵ 200 gift, or you got paid for a freelance gig.
- **Action**: Opens the **Smart Windfall Split** screen so AI guides the student to divide it into Emergency Savings, Investments, Tithe, and Fun money instead of blowing it all in 2 hours.

### 3. 🔄 Friend Paid Me Back (Reimbursement)
- **Example**: A friend sends GH₵ 40 to pay you back for yesterday's food.
- **Action**: Restores the living budget and daily allowance so the student is replenished without counting it as "surprise new income".

### 4. 🏧 Cash-to-MoMo Deposit
- **Example**: You walk to a MoMo agent, give them GH₵ 100 cash, and they deposit it to your phone.
- **Action**: You did not get richer; you just swapped physical paper for digital wallet money! Cedi Wise records the deposit for your ledger **without artificially inflating your monthly income**.

### 5. 💳 Loan Received
- **Example**: XTRACASH or Fido disburses GH₵ 200 to your wallet.
- **Action**: Automatically adds the GH₵ 200 to the **Debt Tracker (`i_owe`)** with repayment reminders, ensuring you never forget to pay back on time.

---

## 🧪 6. Tested Real-World Ghanaian SMS Patterns

The decoder is verified against 9 authentic Ghanaian MTN Mobile Money SMS shapes:
1. `Cash Out made for GHS30.00 to AFRIAXIS VENTURES...`
2. `Payment for GHS207.58 to LibertePay...`
3. `Cash In received for GHS 220.00 from ROZAKELIS GOD ONLY ENTERPRISe...`
4. `Repayment of 0.24 GHS initiated by XTRACASH for loan id 58036864...`
5. `You have received 700.00 GHS from XTRACASH...`
6. `Payment for GHS100.00 to Bills.INV ..Current Balance: GHS 685.59...`
7. `Payment received for GHS 1000.00 from JULIANA ABENA MAWUENYEGAH... Reference: feedingnhandout...`
8. `Your payment of GHS 160.00 to TELECEL PUSH has been completed...`
9. `Payment made for GHS 220.00 to JOSEPH AKWEI ALLOTEY...`

---

## 🤝 7. Collaborator Tips
- If you want to add support for Telecel Cash or AT Money in the future, simply add new regex matchers inside `src/services/momoParser.ts` under Section 2.
- All vendor category mappings are stored in `@cediwise_vendor_categories` in `AsyncStorage`.
- For any questions or updates, reach out to the project team lead!
