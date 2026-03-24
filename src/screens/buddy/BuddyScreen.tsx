import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  TextInput, 
  Clipboard, 
  Alert, 
  ActivityIndicator,
  StatusBar,
  Share
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useUserStore } from '../../store/userStore';
import { useBuddyStore } from '../../store/buddyStore';
import { formatCurrency } from '../../utils/formatters';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Toast from 'react-native-toast-message';
import { EmptyState } from '../../components/EmptyState';

const BuddyScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const user = useUserStore(state => state.user);
  const { 
    connections, 
    activeBuddy, 
    loading, 
    error, 
    loadConnections, 
    createBuddyCode, 
    connectWithBuddy, 
    acceptBuddy, 
    rejectBuddy, 
    removeBuddy,
    sendNudge
  } = useBuddyStore();

  const [buddyCodeEntry, setBuddyCodeEntry] = useState('');
  const myCode = user ? createBuddyCode(user.id) : '';

  useEffect(() => {
    if (user) loadConnections(user.id);
  }, []);

  const handleConnect = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (buddyCodeEntry.length < 6) {
      Alert.alert('Invalid Code', 'Please enter a 6-character buddy code.');
      return;
    }
    await connectWithBuddy(user!.id, buddyCodeEntry);
    setBuddyCodeEntry('');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const copyMyCode = () => {
    Clipboard.setString(myCode);
    Toast.show({
      type: 'success',
      text1: 'Code Copied! 📋',
      text2: 'Share it with your friend.',
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const shareMyCode = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Share.share({
      message: `Chale, join me on Cedi Wise! Use my buddy code ${myCode} so we can keep each other accountable on our financial goals! 👯💸`,
    });
  };

  const handleNudge = async () => {
    if (activeBuddy) {
      await sendNudge(activeBuddy.buddy.id);
      Toast.show({
        type: 'success',
        text1: 'Nudge Sent! 👋',
        text2: `Reminded ${activeBuddy.buddy.name} to log today.`,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.goBack();
  };

  const renderComparison = () => {
    if (!activeBuddy) return null;
    const buddy = activeBuddy.buddy;

    const ComparisonRow = ({ label, myValue, buddyValue, icon }: any) => (
      <View style={[styles.compRow, { borderBottomColor: colors.border }]}>
        <View style={styles.compLabel}>
          <View style={[styles.iconCircle, { backgroundColor: colors.primary + '15' }]}>
            <Ionicons name={icon} size={16} color={colors.primary} />
          </View>
          <Text style={[styles.compLabelText, { color: colors.textSecondary }]}>{label}</Text>
        </View>
        <Text style={[styles.compValue, { color: colors.text }]}>{myValue}</Text>
        <Text style={[styles.compValue, { color: colors.text }]}>{buddyValue}</Text>
      </View>
    );

    return (
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.compHeader}>
          <Text style={[styles.compHeaderText, { color: colors.textTertiary }]}>YOU</Text>
          <Text style={[styles.compHeaderText, { color: colors.textTertiary }]}>BUDDY</Text>
        </View>
        <ComparisonRow label="Streak" myValue={`🔥 ${user?.current_streak || 0}`} buddyValue={`🔥 ${buddy.current_streak}`} icon="flame" />
        <ComparisonRow label="Grade" myValue={user?.current_streak && user.current_streak > 5 ? "A" : "B+"} buddyValue={buddy.monthly_grade || 'N/A'} icon="star" />
        <ComparisonRow label="Level" myValue={`Lv${user?.current_level || 1}`} buddyValue={`Lv${buddy.current_level}`} icon="trending-up" />
        <ComparisonRow label="Badges" myValue="12" buddyValue={buddy.badge_count || 0} icon="medal" />
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity style={[styles.backCircle, { backgroundColor: colors.card }]} onPress={handleBack}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Accountability Buddy</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 40, paddingHorizontal: 24 }}
      >
        {!activeBuddy ? (
          <View>
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Find a Buddy 👯</Text>
              <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
                Financial discipline is easier with friends. Share progress, send nudges, and stay motivated together!
              </Text>

              <View style={styles.codeInputContainer}>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                  placeholder="FRIEND CODE"
                  placeholderTextColor={colors.textTertiary}
                  value={buddyCodeEntry}
                  onChangeText={setBuddyCodeEntry}
                  maxLength={6}
                  autoCapitalize="characters"
                />
                <TouchableOpacity style={[styles.connectBtn, { backgroundColor: colors.primary }]} onPress={handleConnect}>
                  {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.btnText}>Connect</Text>}
                </TouchableOpacity>
              </View>

              <View style={[styles.myCodeBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
                <Text style={[styles.myCodeLabel, { color: colors.textTertiary }]}>SHARE YOUR CODE</Text>
                <Text style={[styles.myCodeText, { color: colors.text }]}>{myCode}</Text>
                <View style={styles.codeActions}>
                  <TouchableOpacity style={styles.codeActionBtn} onPress={copyMyCode}>
                    <Ionicons name="copy-outline" size={20} color={colors.primary} />
                    <Text style={[styles.codeActionText, { color: colors.primary }]}>Copy</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.codeActionBtn} onPress={shareMyCode}>
                    <Ionicons name="share-social-outline" size={20} color={colors.primary} />
                    <Text style={[styles.codeActionText, { color: colors.primary }]}>Share</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {connections.filter(c => c.status === 'pending' && !c.is_initiator).length > 0 ? (
              <View style={styles.pendingSection}>
                 <Text style={[styles.sectionTitle, { color: colors.text }]}>PENDING REQUESTS</Text>
                 {connections.filter(c => c.status === 'pending' && !c.is_initiator).map(conn => (
                    <View key={conn.id} style={[styles.pendingItem, { backgroundColor: colors.card, borderColor: colors.border }]}>
                       <View style={styles.pendingInfo}>
                         <View style={[styles.miniAvatar, { backgroundColor: colors.primary }]}>
                           <Text style={styles.miniAvatarText}>{conn.buddy.name[0]}</Text>
                         </View>
                         <Text style={[styles.pendingName, { color: colors.text }]}>{conn.buddy.name}</Text>
                       </View>
                       <View style={styles.pendingActions}>
                         <TouchableOpacity onPress={() => { acceptBuddy(conn.id); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); }}>
                           <Ionicons name="checkmark-circle" size={36} color={colors.success} />
                         </TouchableOpacity>
                         <TouchableOpacity onPress={() => { rejectBuddy(conn.id); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); }} style={{ marginLeft: 8 }}>
                           <Ionicons name="close-circle" size={36} color={colors.error} />
                         </TouchableOpacity>
                       </View>
                    </View>
                 ))}
              </View>
            ) : (
              <EmptyState 
                emoji="🤝"
                title="No Pending Buddies"
                description="Share your code with a friend to start tracking progress together!"
              />
            )}
          </View>
        ) : (
          <View>
            <LinearGradient 
              colors={isDark ? ['#1A3A25', '#0D0D0D'] : ['#2D8A4E', '#1D5A3E']} 
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.buddyHero}
            >
              <View style={styles.buddyInfo}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{activeBuddy.buddy.name[0]}</Text>
                </View>
                <View style={styles.buddyTexts}>
                  <Text style={styles.buddyName}>{activeBuddy.buddy.name}</Text>
                  <Text style={styles.buddyLevel}>Level {activeBuddy.buddy.current_level} Cedi Master</Text>
                </View>
              </View>
              
              <View style={styles.buddyStats}>
                 <View style={styles.statBox}>
                    <Text style={styles.statLabel}>🔥 STREAK</Text>
                    <Text style={styles.statVal}>{activeBuddy.buddy.current_streak} Days</Text>
                 </View>
                 <div style={styles.divider} />
                 <View style={styles.statBox}>
                    <Text style={styles.statLabel}>📊 GRADE</Text>
                    <Text style={styles.statVal}>{activeBuddy.buddy.monthly_grade || 'B+'}</Text>
                 </View>
              </View>
            </LinearGradient>

            <Text style={[styles.sectionTitle, { color: colors.text }]}>SIDE-BY-SIDE PROGRESS</Text>
            {renderComparison()}

            <TouchableOpacity style={[styles.nudgeBtn, { backgroundColor: colors.primary }]} onPress={handleNudge}>
               <Ionicons name="notifications" size={20} color="#FFF" />
               <Text style={styles.nudgeBtnText}>Send a Nudge 👋</Text>
            </TouchableOpacity>

            <View style={styles.footerActions}>
              <TouchableOpacity 
                style={styles.removeBtn} 
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  Alert.alert('Remove Buddy', 'Stop sharing progress with this friend?', [
                    { text: 'Cancel', style: 'cancel' },
                    { 
                      text: 'Yes, Remove', 
                      style: 'destructive', 
                      onPress: () => {
                        removeBuddy(activeBuddy.id);
                        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                      } 
                    }
                  ]);
                }}
              >
                 <Text style={{ color: colors.error, fontWeight: '700' }}>Remove Buddy Connection</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 20,
    justifyContent: 'space-between'
  },
  backCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  title: { fontSize: 20, fontWeight: '900' },
  
  card: { borderRadius: 24, padding: 24, marginBottom: 24, borderWidth: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 2 },
  cardTitle: { fontSize: 22, fontWeight: '900', marginBottom: 12 },
  cardSub: { fontSize: 15, lineHeight: 24, marginBottom: 24, fontWeight: '500' },
  
  codeInputContainer: { flexDirection: 'row', marginBottom: 24, gap: 12 },
  input: { flex: 1, height: 56, borderWidth: 1, borderRadius: 16, paddingHorizontal: 20, fontSize: 18, letterSpacing: 2, fontWeight: '900' },
  connectBtn: { width: 110, height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  btnText: { color: '#FFF', fontWeight: '900', fontSize: 15 },
  
  myCodeBox: { alignItems: 'center', padding: 24, borderRadius: 20, borderWidth: 1 },
  myCodeLabel: { fontSize: 11, fontWeight: '900', letterSpacing: 1, marginBottom: 12 },
  myCodeText: { fontSize: 32, fontWeight: '900', letterSpacing: 4, marginBottom: 20 },
  codeActions: { flexDirection: 'row', gap: 24 },
  codeActionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  codeActionText: { fontWeight: '800', fontSize: 14 },
  
  buddyHero: { borderRadius: 32, padding: 32, marginBottom: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 20, elevation: 8 },
  buddyInfo: { flexDirection: 'row', alignItems: 'center', marginBottom: 32 },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', marginRight: 20, borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)' },
  avatarText: { color: '#FFF', fontSize: 28, fontWeight: '900' },
  buddyTexts: { flex: 1 },
  buddyName: { color: '#FFF', fontSize: 22, fontWeight: '900', marginBottom: 4 },
  buddyLevel: { color: 'rgba(255,255,255,0.7)', fontSize: 13, fontWeight: '700' },
  buddyStats: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 20, padding: 20 },
  statBox: { flex: 1, alignItems: 'center' },
  divider: { width: 1, height: 30, backgroundColor: 'rgba(255,255,255,0.1)' },
  statLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 10, fontWeight: '900', letterSpacing: 1, marginBottom: 6 },
  statVal: { color: '#FFF', fontSize: 18, fontWeight: '900' },
  
  sectionTitle: { fontSize: 12, fontWeight: '900', letterSpacing: 1.5, marginBottom: 16, marginTop: 8 },
  compHeader: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 12, paddingHorizontal: 4 },
  compHeaderText: { width: 60, textAlign: 'center', fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
  compRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 18, borderBottomWidth: 1 },
  compLabel: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  iconCircle: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  compLabelText: { fontSize: 15, fontWeight: '700' },
  compValue: { width: 60, textAlign: 'center', fontSize: 15, fontWeight: '800' },
  
  nudgeBtn: { height: 60, borderRadius: 20, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginBottom: 24, gap: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  nudgeBtnText: { color: '#FFF', fontWeight: '900', fontSize: 16 },
  footerActions: { alignItems: 'center', marginTop: 10 },
  removeBtn: { padding: 12 },
  
  pendingSection: { marginTop: 10 },
  pendingItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, padding: 16, borderRadius: 20, borderWidth: 1 },
  pendingInfo: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  miniAvatar: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  miniAvatarText: { color: '#FFF', fontWeight: '900', fontSize: 16 },
  pendingName: { fontSize: 16, fontWeight: '800' },
  pendingActions: { flexDirection: 'row', alignItems: 'center' }
});

export default BuddyScreen;
