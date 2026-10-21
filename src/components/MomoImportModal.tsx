/**
 * Cedi Wise — MoMo SMS Import & Review Modal
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * 💡 WHAT THIS COMPONENT DOES:
 *  1. Accepts pasted or clipboard text from MTN Mobile Money SMS alerts.
 *  2. Passes the text to `parseMomoSms` decoder.
 *  3. Displays a clean, ADHD-friendly review card.
 *  4. Handles BOTH Money Out (Expenses) and Money In (Income):
 *     - EXPENSES: Edit category, remember vendor, or exclude from budget.
 *     - INCOME: Choose whether it's Allowance, Windfall, Cash Deposit,
 *       Friend Reimbursement, or a Loan!
 *
 * 🧠 ADHD & COLLABORATOR FRIENDLY:
 *  - Fully commented for team members and project presentations
 *  - High visual hierarchy (no overwhelming clutter)
 *  - Smooth haptic feedback and clear confirmation toasts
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

interface Props {
  visible: boolean;
  onClose: () => void;
  navigation?: any;
}

export default function MomoImportModal({ visible, onClose, navigation }: Props) {
  const { colors, isDark } = useTheme();
  const { showToast } = useToast();
  const { user } = useUserStore();
  const { dailyBudget, todaySpent, monthRemaining, daysRemaining, addWindfallToLiving } = useBudgetStore();
  const { logExpense } = useExpenseStore();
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
    setIsSaving(false);
  };

  /**
   * Auto-detect if an MTN MoMo SMS is currently in the clipboard
   */
  const checkClipboardForMomo = async () => {
    try {
      const clipText = await Clipboard.getStringAsync();
      if (clipText && /ghs|momo|mobile money|transaction/i.test(clipText)) {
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

      // 2. Prepare descriptive note
      const refNote = parsed?.reference ? ` (Ref: ${parsed.reference})` : '';
      const txNote = parsed?.transactionId ? ` [MoMo ID: ${parsed.transactionId}]` : '';
      const description = `${vendorName.trim() || 'MoMo Payment'}${refNote}${txNote}`;

      // 3. Current daily remaining
      const currentDailyRemaining = dailyBudget - todaySpent;

      // 4. Log to expense store (bypasses budget deduction if excludeFromBudget is true)
      await logExpense(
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

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(
        excludeFromBudget
          ? `Logged GH₵${finalAmount.toFixed(2)} (Excluded from budget) 🛡️`
          : `Logged GH₵${finalAmount.toFixed(2)} with MoMo! ✨`,
        'success'
      );

      onClose();
    } catch (e: any) {
      console.error('Error saving MoMo expense:', e);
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

      switch (incomeType) {
        // Option 1: Monthly allowance / pocket money (increases living budget)
        case 'allowance': {
          await logIncome(user.id, {
            amount: finalAmount,
            source: 'Allowance / Pocket Money',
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
          showToast(`GH₵${finalAmount.toFixed(2)} added to living allowance! 🎁`, 'success');
          onClose();
          break;
        }

        // Option 2: Surprise Windfall (launch smart windfall split)
        case 'windfall': {
          onClose();
          if (navigation) {
            navigation.navigate('ReceivedMoney', {
              initialAmount: finalAmount,
              initialPerson: sender,
            });
          }
          break;
        }

        // Option 3: Friend Reimbursement (Friend paying back shared expense)
        case 'reimbursement': {
          // Replenish living budget without marking as a surprise windfall
          addWindfallToLiving(finalAmount);
          await logIncome(user.id, {
            amount: finalAmount,
            source: 'Friend Reimbursement',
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
          showToast(`Budget restored by GH₵${finalAmount.toFixed(2)}! 🔄`, 'success');
          onClose();
          break;
        }

        // Option 4: Physical Cash Deposit to MoMo (wallet transfer, not new income)
        case 'cash_in': {
          await logIncome(user.id, {
            amount: finalAmount,
            source: 'MoMo Cash Deposit (Agent)',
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
          showToast(`Recorded GH₵${finalAmount.toFixed(2)} cash deposit 🏧`, 'success');
          onClose();
          break;
        }

        // Option 5: Loan Received (XTRACASH, Fido, QuickCredit - track as debt!)
        case 'loan': {
          await addDebt(user.id, {
            type: 'i_owe',
            person_name: sender,
            amount: finalAmount,
            reason: `MoMo Loan (Ref: ${parsed?.transactionId || 'App'})`,
          });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          showToast(`GH₵${finalAmount.toFixed(2)} added to Debt Tracker! 💳`, 'success');
          onClose();
          break;
        }
      }
    } catch (e: any) {
      console.error('Failed to handle incoming MoMo money:', e);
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
                        backgroundColor: parsed.type === 'income' ? '#E8F5E9' : '#FFF3E0',
                        borderColor: parsed.type === 'income' ? '#2E7D32' : '#E65100',
                      },
                    ]}
                  >
                    <View style={styles.heroRow}>
                      <Text style={[styles.heroTypeTag, { color: parsed.type === 'income' ? '#2E7D32' : '#E65100' }]}>
                        {parsed.type === 'income' ? '💰 MONEY IN (RECEIVED)' : '💸 MONEY OUT (SPENT)'}
                      </Text>
                      {parsed.transactionId && (
                        <Text style={[styles.txIdText, { color: colors.textSecondary }]}>
                          ID: {parsed.transactionId}
                        </Text>
                      )}
                    </View>

                    <View style={styles.amountInputRow}>
                      <Text style={[styles.currencyPrefix, { color: parsed.type === 'income' ? '#2E7D32' : '#E65100' }]}>
                        GH₵
                      </Text>
                      <TextInput
                        style={[styles.heroAmountInput, { color: parsed.type === 'income' ? '#2E7D32' : '#E65100' }]}
                        value={amountStr}
                        onChangeText={setAmountStr}
                        keyboardType="numeric"
                      />
                    </View>

                    {/* Metadata Chips (Fee & Balance) */}
                    <View style={styles.metaRow}>
                      <View style={styles.metaPill}>
                        <Text style={styles.metaPillLabel}>Fee:</Text>
                        <Text style={styles.metaPillValue}>
                          {parsed.fee > 0 ? `GH₵${parsed.fee.toFixed(2)}` : 'Free'}
                        </Text>
                      </View>

                      {parsed.balanceAfter !== null && (
                        <View style={styles.metaPill}>
                          <Text style={styles.metaPillLabel}>New Bal:</Text>
                          <Text style={styles.metaPillValue}>GH₵{parsed.balanceAfter.toFixed(2)}</Text>
                        </View>
                      )}

                      {parsed.reference && (
                        <View style={styles.metaPill}>
                          <Text style={styles.metaPillLabel}>Ref:</Text>
                          <Text style={styles.metaPillValue} numberOfLines={1}>
                            {parsed.reference}
                          </Text>
                        </View>
                      )}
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

                      {/* Expense Action Button */}
                      <View style={styles.actionBlock}>
                        <TouchableOpacity
                          style={[styles.saveBtn, { backgroundColor: colors.primary, opacity: isSaving ? 0.7 : 1 }]}
                          onPress={handleSaveExpense}
                          disabled={isSaving}
                        >
                          <Ionicons name="checkmark-circle" size={22} color="#FFF" />
                          <Text style={styles.saveBtnText}>
                            {isSaving ? 'Saving...' : `Log GH₵${parseFloat(amountStr || '0').toFixed(2)} →`}
                          </Text>
                        </TouchableOpacity>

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

                      {/* 5 Distinct Income Intent Cards */}
                      <View style={styles.incomeOptionsList}>
                        {/* 1. Allowance / Pocket Money */}
                        <TouchableOpacity
                          style={[
                            styles.incomeOptionCard,
                            {
                              backgroundColor: incomeType === 'allowance' ? '#E8F5E9' : colors.inputBackground,
                              borderColor: incomeType === 'allowance' ? '#2E7D32' : colors.border,
                            },
                          ]}
                          onPress={() => {
                            Haptics.selectionAsync();
                            setIncomeType('allowance');
                          }}
                        >
                          <Text style={styles.incomeCardEmoji}>🎁</Text>
                          <View style={styles.incomeCardContent}>
                            <Text style={[styles.incomeCardTitle, { color: colors.text }]}>
                              Allowance / Pocket Money
                            </Text>
                            <Text style={[styles.incomeCardSub, { color: colors.textSecondary }]}>
                              Support from parents/family. Adds directly to your living allowance.
                            </Text>
                          </View>
                          {incomeType === 'allowance' && (
                            <Ionicons name="checkmark-circle" size={20} color="#2E7D32" />
                          )}
                        </TouchableOpacity>

                        {/* 2. Surprise Windfall */}
                        <TouchableOpacity
                          style={[
                            styles.incomeOptionCard,
                            {
                              backgroundColor: incomeType === 'windfall' ? '#FFF8E1' : colors.inputBackground,
                              borderColor: incomeType === 'windfall' ? '#F57F17' : colors.border,
                            },
                          ]}
                          onPress={() => {
                            Haptics.selectionAsync();
                            setIncomeType('windfall');
                          }}
                        >
                          <Text style={styles.incomeCardEmoji}>⚡</Text>
                          <View style={styles.incomeCardContent}>
                            <Text style={[styles.incomeCardTitle, { color: colors.text }]}>
                              Surprise Windfall / Bonus
                            </Text>
                            <Text style={[styles.incomeCardSub, { color: colors.textSecondary }]}>
                              Unexpected gift or gig. Split smartly into savings, emergency & fun!
                            </Text>
                          </View>
                          {incomeType === 'windfall' && (
                            <Ionicons name="checkmark-circle" size={20} color="#F57F17" />
                          )}
                        </TouchableOpacity>

                        {/* 3. Friend Paid Me Back */}
                        <TouchableOpacity
                          style={[
                            styles.incomeOptionCard,
                            {
                              backgroundColor: incomeType === 'reimbursement' ? '#E3F2FD' : colors.inputBackground,
                              borderColor: incomeType === 'reimbursement' ? '#1976D2' : colors.border,
                            },
                          ]}
                          onPress={() => {
                            Haptics.selectionAsync();
                            setIncomeType('reimbursement');
                          }}
                        >
                          <Text style={styles.incomeCardEmoji}>🔄</Text>
                          <View style={styles.incomeCardContent}>
                            <Text style={[styles.incomeCardTitle, { color: colors.text }]}>
                              Friend Paid Me Back (Reimbursement)
                            </Text>
                            <Text style={[styles.incomeCardSub, { color: colors.textSecondary }]}>
                              Paying back food/trotro you bought for them. Restores your budget!
                            </Text>
                          </View>
                          {incomeType === 'reimbursement' && (
                            <Ionicons name="checkmark-circle" size={20} color="#1976D2" />
                          )}
                        </TouchableOpacity>

                        {/* 4. Cash Deposit from Agent */}
                        <TouchableOpacity
                          style={[
                            styles.incomeOptionCard,
                            {
                              backgroundColor: incomeType === 'cash_in' ? '#EDE7F6' : colors.inputBackground,
                              borderColor: incomeType === 'cash_in' ? '#512DA8' : colors.border,
                            },
                          ]}
                          onPress={() => {
                            Haptics.selectionAsync();
                            setIncomeType('cash_in');
                          }}
                        >
                          <Text style={styles.incomeCardEmoji}>🏧</Text>
                          <View style={styles.incomeCardContent}>
                            <Text style={[styles.incomeCardTitle, { color: colors.text }]}>
                              Cash-to-MoMo Deposit
                            </Text>
                            <Text style={[styles.incomeCardSub, { color: colors.textSecondary }]}>
                              You gave cash to an agent. Records deposit without false income!
                            </Text>
                          </View>
                          {incomeType === 'cash_in' && (
                            <Ionicons name="checkmark-circle" size={20} color="#512DA8" />
                          )}
                        </TouchableOpacity>

                        {/* 5. Loan Received */}
                        <TouchableOpacity
                          style={[
                            styles.incomeOptionCard,
                            {
                              backgroundColor: incomeType === 'loan' ? '#FFEBEE' : colors.inputBackground,
                              borderColor: incomeType === 'loan' ? '#D32F2F' : colors.border,
                            },
                          ]}
                          onPress={() => {
                            Haptics.selectionAsync();
                            setIncomeType('loan');
                          }}
                        >
                          <Text style={styles.incomeCardEmoji}>💳</Text>
                          <View style={styles.incomeCardContent}>
                            <Text style={[styles.incomeCardTitle, { color: colors.text }]}>
                              Loan Received (Debt)
                            </Text>
                            <Text style={[styles.incomeCardSub, { color: colors.textSecondary }]}>
                              e.g. XTRACASH or Fido. Automatically tracks in Debt Tracker.
                            </Text>
                          </View>
                          {incomeType === 'loan' && (
                            <Ionicons name="checkmark-circle" size={20} color="#D32F2F" />
                          )}
                        </TouchableOpacity>
                      </View>

                      {/* Income Action Button */}
                      <View style={styles.actionBlock}>
                        <TouchableOpacity
                          style={[styles.saveBtn, { backgroundColor: colors.primary, opacity: isSaving ? 0.7 : 1 }]}
                          onPress={handleSaveIncome}
                          disabled={isSaving}
                        >
                          <Ionicons name="checkmark-circle" size={22} color="#FFF" />
                          <Text style={styles.saveBtnText}>
                            {incomeType === 'windfall'
                              ? 'Launch Smart Split ⚡'
                              : incomeType === 'reimbursement'
                              ? `Restore GH₵${parseFloat(amountStr || '0').toFixed(2)} to Budget 🔄`
                              : incomeType === 'cash_in'
                              ? `Record GH₵${parseFloat(amountStr || '0').toFixed(2)} Deposit 🏧`
                              : incomeType === 'loan'
                              ? `Add GH₵${parseFloat(amountStr || '0').toFixed(2)} to Debt Tracker 💳`
                              : `Add GH₵${parseFloat(amountStr || '0').toFixed(2)} to Living Budget 🎁`}
                          </Text>
                        </TouchableOpacity>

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
                    </View>
                  )}
                </View>
              )}
            </ScrollView>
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
    backgroundColor: 'rgba(0,0,0,0.06)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    gap: 4,
  },
  metaPillLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#616161',
  },
  metaPillValue: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1A1A1A',
  },
  fieldSection: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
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
