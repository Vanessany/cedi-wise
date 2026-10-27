/**
 * Cedi Wise — MoMo SMS Import & Review Modal
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * 💡 WHAT THIS COMPONENT DOES:
 *  1. Accepts pasted or clipboard text from MTN Mobile Money SMS alerts.
 *  2. Passes the text to `parseMomoSms` decoder.
 *  3. Displays a clean, ADHD-friendly review card.
 *  4. Handles BOTH Money Out (Expenses) and Money In (Income):
 *     - EXPENSES: Edit category, input custom 'Other' details, toggle
 *       cash/momo/bank, remember vendor, or exclude from budget.
 *     - INCOME: Choose whether it's Allowance, Windfall, Cash Deposit,
 *       Friend Reimbursement, Loan, or Other custom income!
 *
 * 🧠 ADHD & COLLABORATOR FRIENDLY:
 *  - High visual contrast in both Light & Dark themes (no washed-out text)
 *  - Supports Physical Cash, MoMo Wallet & Bank Accounts
 *  - Safe global navigation routing
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Switch,
  Alert,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useUserStore } from '../store/userStore';
import { useBudgetStore } from '../store/budgetStore';
import { useExpenseStore } from '../store/expenseStore';
import { useIncomeStore } from '../store/incomeStore';
import { useDebtStore } from '../store/debtStore';
import { parseMomoSms, ParsedMomoTransaction, MomoIncomeSubtype } from '../services/momoParser';
import { getSavedCategoryForVendor, saveVendorCategory } from '../services/vendorCategoryService';
import { EXPENSE_CATEGORIES } from '../constants/categories';
import { navigate } from '../services/navigation';

interface Props {
  visible: boolean;
  onClose: () => void;
  navigation?: any;
}

interface IncomeOptionConfig {
  type: MomoIncomeSubtype;
  emoji: string;
  title: string;
  subtitle: string;
  theme: {
    lightBg: string;
    darkBg: string;
    border: string;
    lightTitle: string;
    darkTitle: string;
    lightSub: string;
    darkSub: string;
  };
}

const INCOME_OPTIONS: IncomeOptionConfig[] = [
  {
    type: 'allowance',
    emoji: '🎁',
    title: 'Allowance / Pocket Money',
    subtitle: 'Support from parents/family. Adds directly to your living allowance.',
    theme: {
      lightBg: '#E8F5E9',
      darkBg: '#0F2C1A',
      border: '#4CAF50',
      lightTitle: '#1B5E20',
      darkTitle: '#A5D6A7',
      lightSub: '#2E7D32',
      darkSub: '#C8E6C9',
    },
  },
  {
    type: 'windfall',
    emoji: '⚡',
    title: 'Surprise Windfall / Bonus',
    subtitle: 'Unexpected gift or gig. Split smartly into savings, emergency & fun!',
    theme: {
      lightBg: '#FFF8E1',
      darkBg: '#332404',
      border: '#FFB300',
      lightTitle: '#E65100',
      darkTitle: '#FFE082',
      lightSub: '#F57F17',
      darkSub: '#FFF3E0',
    },
  },
  {
    type: 'reimbursement',
    emoji: '🔄',
    title: 'Friend Paid Me Back (Reimbursement)',
    subtitle: 'Paying back food/trotro you bought for them. Restores your budget!',
    theme: {
      lightBg: '#E3F2FD',
      darkBg: '#0A2540',
      border: '#29B6F6',
      lightTitle: '#0277BD',
      darkTitle: '#90CAF9',
      lightSub: '#0288D1',
      darkSub: '#E1F5FE',
    },
  },
  {
    type: 'cash_in',
    emoji: '🏧',
    title: 'Cash-to-MoMo Deposit',
    subtitle: 'You gave cash to an agent. Records deposit without false income!',
    theme: {
      lightBg: '#EDE7F6',
      darkBg: '#211538',
      border: '#AB47BC',
      lightTitle: '#4A148C',
      darkTitle: '#CE93D8',
      lightSub: '#6A1B9A',
      darkSub: '#F3E5F5',
    },
  },
  {
    type: 'loan',
    emoji: '💳',
    title: 'Loan Received (Debt)',
    subtitle: 'e.g. XTRACASH or Fido. Automatically tracks in Debt Tracker.',
    theme: {
      lightBg: '#FFEBEE',
      darkBg: '#381212',
      border: '#EF5350',
      lightTitle: '#B71C1C',
      darkTitle: '#EF9A9A',
      lightSub: '#C62828',
      darkSub: '#FFCDD2',
    },
  },
  {
    type: 'other',
    emoji: '❓',
    title: 'Other / Custom Income',
    subtitle: 'Sold an item, freelance gig, or gift. Specify details below.',
    theme: {
      lightBg: '#ECEFF1',
      darkBg: '#1A232A',
      border: '#78909C',
      lightTitle: '#37474F',
      darkTitle: '#B0BEC5',
      lightSub: '#546E7A',
      darkSub: '#CFD8DC',
    },
  },
];

export default function MomoImportModal({ visible, onClose, navigation }: Props) {
  const { colors, isDark } = useTheme();
  const { showToast } = useToast();
  const { user } = useUserStore();
  const { dailyBudget, todaySpent, monthRemaining, daysRemaining, addWindfallToLiving } = useBudgetStore();
  const { logExpense, confirmExpense } = useExpenseStore();
  const { logIncome } = useIncomeStore();
  const { addDebt } = useDebtStore();

  // ─── LOCAL STATE ────────────────────────────────────────────────
  const [rawText, setRawText] = useState('');
  const [parsed, setParsed] = useState<ParsedMomoTransaction | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('other');
  const [vendorName, setVendorName] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [excludeFromBudget, setExcludeFromBudget] = useState(false);
  const [rememberVendor, setRememberVendor] = useState(true);
  const [incomeType, setIncomeType] = useState<MomoIncomeSubtype>('allowance');
  const [paymentMethod, setPaymentMethod] = useState<'momo' | 'cash' | 'bank'>('momo');
  const [customCategoryNote, setCustomCategoryNote] = useState('');
  const [customIncomeNote, setCustomIncomeNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // ─── LIFECYCLE ──────────────────────────────────────────────────
  useEffect(() => {
    if (visible) {
      checkClipboardForMomo();
    } else {
      resetState();
    }
  }, [visible]);

  const resetState = () => {
    setRawText('');
    setParsed(null);
    setSelectedCategoryId('other');
    setVendorName('');
    setAmountStr('');
    setExcludeFromBudget(false);
    setRememberVendor(true);
    setIncomeType('allowance');
    setPaymentMethod('momo');
    setCustomCategoryNote('');
    setCustomIncomeNote('');
    setIsSaving(false);
  };

  /**
   * Auto-detect if an MTN MoMo SMS is currently in the clipboard
   */
  const checkClipboardForMomo = async () => {
    try {
      const clipText = await Clipboard.getStringAsync();
      if (clipText && /ghs|gh₵|momo|mobile money|transaction|debit|credit|acct|payment/i.test(clipText)) {
        handleParseText(clipText);
      }
    } catch (e) {
      // Silently ignore clipboard permission errors
    }
  };

  /**
   * Manual Paste button trigger
   */
  const handlePasteFromClipboard = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const clipText = await Clipboard.getStringAsync();
      if (!clipText || !clipText.trim()) {
        Alert.alert('Clipboard Empty', 'Please copy an MTN MoMo SMS alert first, then tap Paste.');
        return;
      }
      handleParseText(clipText);
    } catch (e) {
      Alert.alert('Notice', 'Could not read from clipboard.');
    }
  };

  /**
   * Main text parsing handler
   */
  const handleParseText = async (text: string) => {
    setRawText(text);
    if (!text.trim()) {
      setParsed(null);
      return;
    }

    const res = parseMomoSms(text);
    setParsed(res);

    if (res.success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setAmountStr(res.amount > 0 ? res.amount.toString() : '');
      setVendorName(res.vendor);

      if (res.suggestedChannel) {
        setPaymentMethod(res.suggestedChannel);
      }

      if (res.type === 'income') {
        setIncomeType(res.incomeSubtype || 'allowance');
      } else {
        // Check if user previously saved a custom category for this vendor
        const savedCatId = await getSavedCategoryForVendor(res.vendor);
        if (savedCatId) {
          setSelectedCategoryId(savedCatId);
        } else {
          setSelectedCategoryId(res.categoryId || 'other');
        }
      }
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
  };

  // ─── EXPENSE SAVING LOGIC ────────────────────────────────────────
  const handleSaveExpense = async () => {
    if (!user) {
      Alert.alert('Error', 'User profile not found.');
      return;
    }

    const finalAmount = parseFloat(amountStr);
    if (!finalAmount || finalAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please verify the transaction amount.');
      return;
    }

    setIsSaving(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      // 1. Remember vendor category if toggled
      if (rememberVendor && vendorName.trim()) {
        await saveVendorCategory(vendorName.trim(), selectedCategoryId);
      }

      // 2. Prepare descriptive note with payment method and custom note
      const methodTag = paymentMethod === 'cash' ? 'Cash' : paymentMethod === 'bank' ? 'Bank' : 'MoMo';
      const customNote = selectedCategoryId === 'other' && customCategoryNote.trim() ? ` [${customCategoryNote.trim()}]` : '';
      const refNote = parsed?.reference ? ` (Ref: ${parsed.reference})` : '';
      const txNote = parsed?.transactionId ? ` [TxID: ${parsed.transactionId}]` : '';
      const description = `${vendorName.trim() || 'Payment'}${customNote} (${methodTag})${refNote}${txNote}`;

      // 3. Current daily remaining
      const currentDailyRemaining = dailyBudget - todaySpent;

      // 4. Log to expense store (bypasses budget deduction if excludeFromBudget is true)
      const expRes = await logExpense(
        user.id,
        {
          amount: finalAmount,
          category: selectedCategoryId,
          description,
          excludeFromBudget,
          isNeed: true,
        },
        currentDailyRemaining,
        dailyBudget,
        monthRemaining,
        daysRemaining
      );

      // CRITICAL: Since this MoMo/Bank transaction already happened in real life,
      // if logExpense put it in pending state for a guilt check, confirm it immediately!
      if (expRes?.shouldTriggerGuiltCheck) {
        await confirmExpense(user.id);
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(
        excludeFromBudget
          ? `Logged GH₵${finalAmount.toFixed(2)} (Excluded from budget) 🛡️`
          : `Logged GH₵${finalAmount.toFixed(2)} (${methodTag})! ✨`,
        'success'
      );

      onClose();
    } catch (e: any) {
      console.error('Error saving expense:', e);
      Alert.alert('Save Failed', e?.message || 'Could not record transaction.');
    } finally {
      setIsSaving(false);
    }
  };

  // ─── INCOME SAVING LOGIC (Answers "What if receiving money too?") ──
  const handleSaveIncome = async () => {
    if (!user) return;
    const finalAmount = parseFloat(amountStr);
    if (!finalAmount || finalAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount.');
      return;
    }

    setIsSaving(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const sender = vendorName.trim() || 'MoMo Sender';
      const methodTag = paymentMethod === 'cash' ? 'Cash' : paymentMethod === 'bank' ? 'Bank' : 'MoMo';

      switch (incomeType) {
        // Option 1: Monthly allowance / pocket money (increases living budget)
        case 'allowance': {
          await logIncome(user.id, {
            amount: finalAmount,
            source: `Allowance / Pocket Money (${methodTag})`,
            sourcePerson: sender,
            splits: {
              living: finalAmount,
              emergency: 0,
              investment: 0,
              debt: 0,
              tithe: 0,
              fun: 0,
              business: 0,
              savings_goal: 0,
            },
            discussedWithAi: false,
          });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          showToast(`GH₵${finalAmount.toFixed(2)} added to living allowance (${methodTag})! 🎁`, 'success');
          onClose();
          break;
        }

        // Option 2: Surprise Windfall (Immediate 1-tap save into living budget & balance)
        case 'windfall': {
          await logIncome(user.id, {
            amount: finalAmount,
            source: `Surprise Windfall / Bonus (${methodTag})`,
            sourcePerson: sender,
            splits: {
              living: finalAmount,
              emergency: 0,
              investment: 0,
              debt: 0,
              tithe: 0,
              fun: 0,
              business: 0,
              savings_goal: 0,
            },
            discussedWithAi: false,
            description: customIncomeNote || undefined,
          });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          showToast(`GH₵${finalAmount.toFixed(2)} windfall added to budget (${methodTag})! ⚡`, 'success');
          onClose();
          break;
        }

        // Option 3: Friend Reimbursement (Friend paying back shared expense)
        case 'reimbursement': {
          await logIncome(user.id, {
            amount: finalAmount,
            source: `Friend Reimbursement (${methodTag})`,
            sourcePerson: sender,
            splits: {
              living: finalAmount,
              emergency: 0,
              investment: 0,
              debt: 0,
              tithe: 0,
              fun: 0,
              business: 0,
              savings_goal: 0,
            },
            discussedWithAi: false,
          });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          showToast(`Budget restored by GH₵${finalAmount.toFixed(2)} (${methodTag})! 🔄`, 'success');
          onClose();
          break;
        }

        // Option 4: Physical Cash Deposit to MoMo (wallet transfer, not new income)
        case 'cash_in': {
          await logIncome(user.id, {
            amount: finalAmount,
            source: `Cash-to-MoMo Deposit (${methodTag})`,
            sourcePerson: sender,
            splits: {
              living: 0,
              emergency: 0,
              investment: 0,
              debt: 0,
              tithe: 0,
              fun: 0,
              business: 0,
              savings_goal: 0,
            },
            discussedWithAi: false,
          });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          showToast(`Recorded GH₵${finalAmount.toFixed(2)} deposit 🏧`, 'success');
          onClose();
          break;
        }

        // Option 5: Loan Received (XTRACASH, Fido, QuickCredit - track as debt!)
        case 'loan': {
          await addDebt(user.id, {
            type: 'i_owe',
            person_name: sender,
            amount: finalAmount,
            reason: `Loan via ${methodTag} (Ref: ${parsed?.transactionId || 'App'})`,
          });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          showToast(`GH₵${finalAmount.toFixed(2)} added to Debt Tracker! 💳`, 'success');
          onClose();
          break;
        }

        // Option 6: Other / Custom Income
        case 'other': {
          const note = customIncomeNote.trim() || 'Custom Income';
          await logIncome(user.id, {
            amount: finalAmount,
            source: `${note} (${methodTag})`,
            sourcePerson: sender,
            splits: {
              living: finalAmount,
              emergency: 0,
              investment: 0,
              debt: 0,
              tithe: 0,
              fun: 0,
              business: 0,
              savings_goal: 0,
            },
            discussedWithAi: false,
          });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          showToast(`Recorded GH₵${finalAmount.toFixed(2)} (${note})! ✨`, 'success');
          onClose();
          break;
        }
      }
    } catch (e: any) {
      console.error('Failed to handle incoming money:', e);
      Alert.alert('Error', e?.message || 'Could not process incoming transaction.');
    } finally {
      setIsSaving(false);
    }
  };

  // Find active expense category
  const activeCategory = EXPENSE_CATEGORIES.find((c) => c.id === selectedCategoryId) || EXPENSE_CATEGORIES[0];

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={styles.overlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={[styles.sheet, { backgroundColor: colors.card }]}
          >
            {/* ─── MODAL HEADER ─── */}
            <View style={styles.sheetHeader}>
              <View style={styles.headerLeft}>
                <View style={[styles.momoBadge, { backgroundColor: '#FFCC00' }]}>
                  <Text style={styles.momoBadgeText}>MTN MoMo</Text>
                </View>
                <Text style={[styles.title, { color: colors.text }]}>Smart SMS Decoder</Text>
              </View>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
              {/* ─── PASTE INPUT VIEW (When no SMS is parsed yet) ─── */}
              {!parsed?.success ? (
                <View style={styles.emptyContainer}>
                  <Text style={[styles.helperTitle, { color: colors.text }]}>
                    Paste any MTN MoMo SMS text below:
                  </Text>
                  <Text style={[styles.helperSub, { color: colors.textSecondary }]}>
                    We will instantly extract the amount, who you paid, fees, and balance.
                  </Text>

                  <TextInput
                    style={[
                      styles.rawTextInput,
                      {
                        backgroundColor: colors.inputBackground,
                        color: colors.text,
                        borderColor: colors.border,
                      },
                    ]}
                    multiline
                    numberOfLines={4}
                    placeholder="e.g. Payment for GHS45.00 to KFC completed. Current Balance: GHS 120.00..."
                    placeholderTextColor={colors.textTertiary}
                    value={rawText}
                    onChangeText={handleParseText}
                  />

                  {parsed?.errorMessage && (
                    <View style={styles.errorBanner}>
                      <Ionicons name="alert-circle" size={18} color="#D32F2F" />
                      <Text style={styles.errorBannerText}>{parsed.errorMessage}</Text>
                    </View>
                  )}

                  <TouchableOpacity style={[styles.pasteBtn, { backgroundColor: colors.primary }]} onPress={handlePasteFromClipboard}>
                    <Ionicons name="clipboard-outline" size={20} color="#FFF" />
                    <Text style={styles.pasteBtnText}>📋 Paste from Clipboard</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                /* ─── PARSED TRANSACTION REVIEW CARD ─── */
                <View style={styles.reviewContainer}>
                  {/* Amount & Type Hero Card */}
                  <View
                    style={[
                      styles.heroBox,
                      {
                        backgroundColor: parsed.type === 'income' 
                          ? (isDark ? '#0F2C1A' : '#E8F5E9') 
                          : (isDark ? '#3D2005' : '#FFF3E0'),
                        borderColor: parsed.type === 'income' 
                          ? (isDark ? '#4CAF50' : '#2E7D32') 
                          : (isDark ? '#FF9800' : '#E65100'),
                      },
                    ]}
                  >
                    <View style={styles.heroRow}>
                      <Text
                        style={[
                          styles.heroTypeTag,
                          {
                            color: parsed.type === 'income' 
                              ? (isDark ? '#A5D6A7' : '#1B5E20') 
                              : (isDark ? '#FFB74D' : '#E65100'),
                          },
                        ]}
                      >
                        {parsed.type === 'income' ? '💰 MONEY IN (RECEIVED)' : '💸 MONEY OUT (SPENT)'}
                      </Text>
                      {parsed.transactionId && (
                        <Text style={[styles.txIdText, { color: isDark ? '#B0BEC5' : colors.textSecondary }]}>
                          ID: {parsed.transactionId}
                        </Text>
                      )}
                    </View>

                    <View style={styles.amountInputRow}>
                      <Text
                        style={[
                          styles.currencyPrefix,
                          {
                            color: parsed.type === 'income' 
                              ? (isDark ? '#A5D6A7' : '#1B5E20') 
                              : (isDark ? '#FFB74D' : '#E65100'),
                          },
                        ]}
                      >
                        GH₵
                      </Text>
                      <TextInput
                        style={[
                          styles.heroAmountInput,
                          {
                            color: parsed.type === 'income' 
                              ? (isDark ? '#C8E6C9' : '#1B5E20') 
                              : (isDark ? '#FFE082' : '#E65100'),
                          },
                        ]}
                        value={amountStr}
                        onChangeText={setAmountStr}
                        keyboardType="numeric"
                      />
                    </View>

                    {/* Metadata Chips (Fee & Balance) */}
                    <View style={styles.metaRow}>
                      <View
                        style={[
                          styles.metaPill,
                          { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' },
                        ]}
                      >
                        <Text style={[styles.metaPillLabel, { color: isDark ? '#90A4AE' : '#616161' }]}>
                          Fee:
                        </Text>
                        <Text style={[styles.metaPillValue, { color: isDark ? '#ECEFF1' : '#1A1A1A' }]}>
                          {parsed.fee > 0 ? `GH₵${parsed.fee.toFixed(2)}` : 'Free'}
                        </Text>
                      </View>

                      {parsed.balanceAfter !== null && (
                        <View
                          style={[
                            styles.metaPill,
                            { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' },
                          ]}
                        >
                          <Text style={[styles.metaPillLabel, { color: isDark ? '#90A4AE' : '#616161' }]}>
                            New Bal:
                          </Text>
                          <Text style={[styles.metaPillValue, { color: isDark ? '#ECEFF1' : '#1A1A1A' }]}>
                            GH₵{parsed.balanceAfter.toFixed(2)}
                          </Text>
                        </View>
                      )}

                      {parsed.reference && (
                        <View
                          style={[
                            styles.metaPill,
                            { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' },
                          ]}
                        >
                          <Text style={[styles.metaPillLabel, { color: isDark ? '#90A4AE' : '#616161' }]}>
                            Ref:
                          </Text>
                          <Text style={[styles.metaPillValue, { color: isDark ? '#ECEFF1' : '#1A1A1A' }]} numberOfLines={1}>
                            {parsed.reference}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>

                  {/* Payment / Account Method Selector */}
                  <View style={styles.methodContainer}>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                      {parsed.type === 'income' ? 'Received via:' : 'Paid with:'}
                    </Text>
                    <View style={styles.methodRow}>
                      {[
                        { id: 'momo', label: '📱 MoMo Wallet', color: '#FFB300' },
                        { id: 'cash', label: '💵 Physical Cash', color: '#2D8A4E' },
                        { id: 'bank', label: '🏦 Bank Account', color: '#1976D2' },
                      ].map((m) => {
                        const isSelected = paymentMethod === m.id;
                        return (
                          <TouchableOpacity
                            key={m.id}
                            style={[
                              styles.methodBtn,
                              {
                                backgroundColor: isSelected ? m.color : colors.inputBackground,
                                borderColor: isSelected ? m.color : colors.border,
                              },
                            ]}
                            onPress={() => {
                              Haptics.selectionAsync();
                              setPaymentMethod(m.id as any);
                            }}
                          >
                            <Text
                              style={[
                                styles.methodBtnTxt,
                                {
                                  color: isSelected ? (m.id === 'momo' ? '#000' : '#FFF') : colors.text,
                                  fontWeight: isSelected ? '800' : '600',
                                },
                              ]}
                            >
                              {m.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  {/* Vendor / Counterparty Input */}
                  <View style={styles.fieldSection}>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                      {parsed.type === 'income' ? 'Received From:' : 'Paid To:'}
                    </Text>
                    <TextInput
                      style={[
                        styles.fieldInput,
                        {
                          backgroundColor: colors.inputBackground,
                          color: colors.text,
                          borderColor: colors.border,
                        },
                      ]}
                      value={vendorName}
                      onChangeText={setVendorName}
                      placeholder="Vendor / Person name"
                      placeholderTextColor={colors.textTertiary}
                    />
                  </View>

                  {/* ──────────────────────────────────────────────────────── */}
                  {/* EXPENSE FLOW: Categories & Toggles                       */}
                  {/* ──────────────────────────────────────────────────────── */}
                  {parsed.type === 'expense' && (
                    <>
                      <View style={styles.fieldSection}>
                        <View style={styles.categoryHeaderRow}>
                          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Category:</Text>
                          <View style={[styles.activeCatBadge, { backgroundColor: activeCategory.color + '20' }]}>
                            <Text style={styles.activeCatBadgeText}>
                              {activeCategory.emoji} {activeCategory.name}
                            </Text>
                          </View>
                        </View>

                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          contentContainerStyle={styles.categoryScroll}
                        >
                          {EXPENSE_CATEGORIES.map((cat) => {
                            const isSelected = cat.id === selectedCategoryId;
                            return (
                              <TouchableOpacity
                                key={cat.id}
                                style={[
                                  styles.catChip,
                                  {
                                    backgroundColor: isSelected ? cat.color : colors.inputBackground,
                                    borderColor: isSelected ? cat.color : colors.border,
                                  },
                                ]}
                                onPress={() => {
                                  Haptics.selectionAsync();
                                  setSelectedCategoryId(cat.id);
                                }}
                              >
                                <Text style={styles.catChipEmoji}>{cat.emoji}</Text>
                                <Text
                                  style={[
                                    styles.catChipText,
                                    { color: isSelected ? '#FFF' : colors.text, fontWeight: isSelected ? '700' : '500' },
                                  ]}
                                >
                                  {cat.name}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </ScrollView>
                      </View>

                      {/* Custom Note input if 'Other' category is selected */}
                      {selectedCategoryId === 'other' && (
                        <View style={styles.fieldSection}>
                          <Text style={[styles.specifyLabel, { color: colors.primary }]}>
                            Specify what 'Other' is for:
                          </Text>
                          <TextInput
                            style={[
                              styles.fieldInput,
                              {
                                backgroundColor: colors.inputBackground,
                                color: colors.text,
                                borderColor: colors.primary,
                                borderWidth: 1.5,
                              },
                            ]}
                            value={customCategoryNote}
                            onChangeText={setCustomCategoryNote}
                            placeholder="e.g. Laundry, Printing, Gym, Barbershop, Room repairs"
                            placeholderTextColor={colors.textTertiary}
                          />
                        </View>
                      )}

                      {/* Toggles */}
                      <View style={[styles.togglesCard, { backgroundColor: colors.inputBackground, borderColor: colors.border }]}>
                        {/* Remember Vendor Toggle */}
                        <View style={styles.toggleRow}>
                          <View style={styles.toggleInfo}>
                            <Text style={[styles.toggleTitle, { color: colors.text }]}>
                              Always remember for this vendor
                            </Text>
                            <Text style={[styles.toggleSub, { color: colors.textSecondary }]}>
                              Auto-select "{activeCategory.name}" when paying {vendorName || 'this vendor'}
                            </Text>
                          </View>
                          <Switch
                            value={rememberVendor}
                            onValueChange={setRememberVendor}
                            trackColor={{ false: colors.border, true: colors.primary }}
                            thumbColor="#FFF"
                          />
                        </View>

                        <View style={[styles.toggleDivider, { backgroundColor: colors.border }]} />

                        {/* Exclude From Budget Toggle */}
                        <View style={styles.toggleRow}>
                          <View style={styles.toggleInfo}>
                            <Text style={[styles.toggleTitle, { color: colors.text }]}>
                              Don't deduct from daily budget 🛡️
                            </Text>
                            <Text style={[styles.toggleSub, { color: colors.textSecondary }]}>
                              Use for pass-through money, family errands, or transfers
                            </Text>
                          </View>
                          <Switch
                            value={excludeFromBudget}
                            onValueChange={(val) => {
                              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                              setExcludeFromBudget(val);
                            }}
                            trackColor={{ false: colors.border, true: '#FF9800' }}
                            thumbColor="#FFF"
                          />
                        </View>
                      </View>

                    </>
                  )}

                  {/* ──────────────────────────────────────────────────────── */}
                  {/* INCOME FLOW: "What If Receiving Money Too?"               */}
                  {/* ──────────────────────────────────────────────────────── */}
                  {parsed.type === 'income' && (
                    <View style={styles.incomeSection}>
                      <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                        What kind of money did you receive?
                      </Text>

                      {/* 6 High-Contrast Income Intent Cards */}
                      <View style={styles.incomeOptionsList}>
                        {INCOME_OPTIONS.map((opt) => {
                          const isSelected = incomeType === opt.type;
                          const cardBg = isSelected
                            ? (isDark ? opt.theme.darkBg : opt.theme.lightBg)
                            : colors.inputBackground;
                          const borderColor = isSelected ? opt.theme.border : colors.border;
                          const titleColor = isSelected
                            ? (isDark ? opt.theme.darkTitle : opt.theme.lightTitle)
                            : colors.text;
                          const subColor = isSelected
                            ? (isDark ? opt.theme.darkSub : opt.theme.lightSub)
                            : colors.textSecondary;

                          return (
                            <TouchableOpacity
                              key={opt.type}
                              style={[
                                styles.incomeOptionCard,
                                {
                                  backgroundColor: cardBg,
                                  borderColor: borderColor,
                                },
                              ]}
                              onPress={() => {
                                Haptics.selectionAsync();
                                setIncomeType(opt.type);
                              }}
                            >
                              <Text style={styles.incomeCardEmoji}>{opt.emoji}</Text>
                              <View style={styles.incomeCardContent}>
                                <Text style={[styles.incomeCardTitle, { color: titleColor }]}>
                                  {opt.title}
                                </Text>
                                <Text style={[styles.incomeCardSub, { color: subColor }]}>
                                  {opt.subtitle}
                                </Text>
                              </View>
                              {isSelected && (
                                <Ionicons name="checkmark-circle" size={22} color={opt.theme.border} />
                              )}
                            </TouchableOpacity>
                          );
                        })}
                      </View>

                      {/* Custom Note input if 'Other' income is selected */}
                      {incomeType === 'other' && (
                        <View style={styles.fieldSection}>
                          <Text style={[styles.specifyLabel, { color: colors.primary }]}>
                            Specify what this income is for:
                          </Text>
                          <TextInput
                            style={[
                              styles.fieldInput,
                              {
                                backgroundColor: colors.inputBackground,
                                color: colors.text,
                                borderColor: colors.primary,
                                borderWidth: 1.5,
                              },
                            ]}
                            value={customIncomeNote}
                            onChangeText={setCustomIncomeNote}
                            placeholder="e.g. Sold old textbook, Freelance graphic design, Cash gift"
                            placeholderTextColor={colors.textTertiary}
                          />
                        </View>
                      )}
                    </View>
                  )}
                </View>
              )}
            </ScrollView>

            {/* ─── FIXED STICKY ACTION BAR AT BOTTOM (ALWAYS VISIBLE) ─── */}
            {parsed?.success && (
              <View style={[styles.stickyFooter, { borderTopColor: colors.border }]}>
                {parsed.type === 'expense' ? (
                  <TouchableOpacity
                    style={[styles.saveBtn, { backgroundColor: colors.primary, opacity: isSaving ? 0.7 : 1 }]}
                    onPress={handleSaveExpense}
                    disabled={isSaving}
                  >
                    <Ionicons name="checkmark-circle" size={22} color="#FFF" />
                    <Text style={styles.saveBtnText}>
                      {isSaving
                        ? 'Saving...'
                        : `Log GH₵${parseFloat(amountStr || '0').toFixed(2)} (${paymentMethod === 'cash' ? 'Cash' : paymentMethod === 'bank' ? 'Bank' : 'MoMo'}) →`}
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <View style={{ gap: 8 }}>
                    <TouchableOpacity
                      style={[styles.saveBtn, { backgroundColor: '#2D8A4E', opacity: isSaving ? 0.7 : 1 }]}
                      onPress={handleSaveIncome}
                      disabled={isSaving}
                    >
                      <Ionicons name="checkmark-circle" size={22} color="#FFF" />
                      <Text style={styles.saveBtnText}>
                        {isSaving
                          ? 'Saving...'
                          : incomeType === 'windfall'
                          ? `Log GH₵${parseFloat(amountStr || '0').toFixed(2)} as Windfall ⚡`
                          : incomeType === 'reimbursement'
                          ? `Restore GH₵${parseFloat(amountStr || '0').toFixed(2)} to Budget 🔄`
                          : incomeType === 'cash_in'
                          ? `Record GH₵${parseFloat(amountStr || '0').toFixed(2)} Deposit 🏧`
                          : incomeType === 'loan'
                          ? `Add GH₵${parseFloat(amountStr || '0').toFixed(2)} to Debt Tracker 💳`
                          : `Add GH₵${parseFloat(amountStr || '0').toFixed(2)} to Living Budget 🎁`}
                      </Text>
                    </TouchableOpacity>

                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <TouchableOpacity
                        style={[styles.splitSubBtn, { flex: 1, backgroundColor: isDark ? colors.card : '#F0F9F4', borderColor: '#2D8A4E', borderWidth: 1 }]}
                        onPress={() => {
                          onClose();
                          navigate('ReceivedMoney', {
                            initialAmount: parseFloat(amountStr || '0'),
                            initialPerson: vendorName.trim() || 'MoMo Sender',
                            initialPaymentMethod: paymentMethod,
                            initialNote: customIncomeNote,
                            initialSource: incomeType === 'allowance' ? 'allowance' : 'gift',
                          });
                        }}
                      >
                        <Text style={[styles.splitSubBtnText, { color: '#2D8A4E', textAlign: 'center' }]}>
                          🛡️ Deductibles & Split
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.splitSubBtn, { flex: 1, backgroundColor: isDark ? colors.card : '#E8F5E9', borderColor: '#2D8A4E', borderWidth: 1 }]}
                        onPress={() => {
                          onClose();
                          const amt = parseFloat(amountStr || '0');
                          const sender = vendorName.trim() || 'MoMo Sender';
                          const msg = `I just received GH₵${amt.toFixed(2)} via MoMo from ${sender}. Should I put it into living expenses or apply deductibles like tithe, emergency fund, and susu?`;
                          navigate('Chat', {
                            initialMessage: msg,
                            feature: 'income_advice',
                          });
                        }}
                      >
                        <Text style={[styles.splitSubBtnText, { color: '#2D8A4E', textAlign: 'center' }]}>
                          💬 Discuss with AI
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                <TouchableOpacity
                  style={styles.resetBtn}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    resetState();
                  }}
                >
                  <Text style={[styles.resetBtnText, { color: colors.textSecondary }]}>Paste Different SMS</Text>
                </TouchableOpacity>
              </View>
            )}
          </KeyboardAvoidingView>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

// ─── STYLES (ADHD Clean & High Contrast) ─────────────────────────
const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 18,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    maxHeight: '92%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  momoBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  momoBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#000',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
  closeBtn: {
    padding: 6,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  emptyContainer: {
    paddingVertical: 10,
  },
  helperTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },
  helperSub: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 14,
  },
  rawTextInput: {
    borderRadius: 16,
    padding: 14,
    fontSize: 14,
    borderWidth: 1,
    textAlignVertical: 'top',
    minHeight: 100,
    marginBottom: 14,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFEBEE',
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
    gap: 8,
  },
  errorBannerText: {
    fontSize: 13,
    color: '#C62828',
    flex: 1,
  },
  pasteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    gap: 8,
  },
  pasteBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
  reviewContainer: {
    paddingTop: 4,
  },
  heroBox: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    marginBottom: 16,
  },
  heroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  heroTypeTag: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  txIdText: {
    fontSize: 11,
    fontWeight: '600',
  },
  amountInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },
  currencyPrefix: {
    fontSize: 26,
    fontWeight: '800',
    marginRight: 6,
  },
  heroAmountInput: {
    fontSize: 34,
    fontWeight: '900',
    flex: 1,
    padding: 0,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    gap: 4,
  },
  metaPillLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  metaPillValue: {
    fontSize: 11,
    fontWeight: '800',
  },
  methodContainer: {
    marginBottom: 16,
  },
  methodRow: {
    flexDirection: 'row',
    gap: 8,
  },
  methodBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1.5,
  },
  methodBtnTxt: {
    fontSize: 12,
  },
  fieldSection: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  specifyLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  fieldInput: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontWeight: '600',
    borderWidth: 1,
  },
  categoryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  activeCatBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  activeCatBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1A1A1A',
  },
  categoryScroll: {
    gap: 8,
    paddingVertical: 4,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
  },
  catChipEmoji: {
    fontSize: 16,
  },
  catChipText: {
    fontSize: 13,
  },
  togglesCard: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    marginBottom: 20,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleInfo: {
    flex: 1,
    marginRight: 12,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  toggleSub: {
    fontSize: 12,
    lineHeight: 16,
  },
  toggleDivider: {
    height: 1,
    marginVertical: 12,
  },
  incomeSection: {
    marginBottom: 10,
  },
  incomeOptionsList: {
    gap: 10,
    marginBottom: 16,
  },
  incomeOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    gap: 12,
  },
  incomeCardEmoji: {
    fontSize: 24,
  },
  incomeCardContent: {
    flex: 1,
  },
  incomeCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  incomeCardSub: {
    fontSize: 11,
    lineHeight: 15,
  },
  actionBlock: {
    gap: 10,
    marginTop: 4,
  },
  stickyFooter: {
    paddingTop: 12,
    borderTopWidth: 1,
    marginTop: 4,
  },
  splitSubBtn: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  splitSubBtnText: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 16,
    gap: 8,
  },
  saveBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
  },
  resetBtn: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  resetBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
