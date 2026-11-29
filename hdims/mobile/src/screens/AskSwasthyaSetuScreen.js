import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../utils/theme';
import { Header } from '../components/Header';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { insightsApi } from '../services/api';

const QUICK_QUESTIONS = [
  'Which district has the highest OPD?',
  'Which hospitals have pending reports?',
  'Show vaccination trends for the last three months.',
  'Which hospitals have low bed availability?',
];

export const AskSwasthyaSetuScreen = ({ navigation }) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const flatListRef = useRef(null);

  const getInitialScopeText = () => {
    if (user?.role === 'HOSPITAL_STAFF') {
      return `Authorized Scope: ${user.hospital?.name || 'Your Hospital'}`;
    }
    if (user?.role === 'DISTRICT_OFFICER') {
      return `Authorized Scope: ${user.district?.name || 'Your District'}`;
    }
    return 'Authorized Scope: All Districts (Super Admin)';
  };

  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'ai',
      text: 'Hello! I am SwasthyaSetu AI. Ask me about healthcare performance, OPD trends, pending reports, vaccination coverage, or bed availability. All answers are strictly computed from your authorized HDIMS database records.',
      dataPoints: [],
      followUps: QUICK_QUESTIONS,
      status: 'delivered',
    },
  ]);

  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);

  const sendQuestion = async (questionText) => {
    const trimmed = (questionText || inputText).trim();
    if (!trimmed || sending) return;

    const userMsgId = `u_${Date.now()}`;
    const aiTempId = `ai_${Date.now()}`;

    const userMessage = {
      id: userMsgId,
      sender: 'user',
      text: trimmed,
      status: 'sending',
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setSending(true);

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);

    try {
      const res = await insightsApi.askAi(trimmed);
      const payload = res.data;

      // Mark user message delivered & append grounded AI answer
      setMessages((prev) => [
        ...prev.map((m) => (m.id === userMsgId ? { ...m, status: 'delivered' } : m)),
        {
          id: aiTempId,
          sender: 'ai',
          text: payload.answer,
          dataPoints: payload.dataPoints || [],
          scopeLabel: payload.scopeLabel,
          followUps: payload.suggestedFollowUps || [],
          status: 'delivered',
        },
      ]);
    } catch (e) {
      const errMsg = e.response?.data?.message || 'Unable to reach SwasthyaSetu analytics engine.';
      setMessages((prev) =>
        prev.map((m) =>
          m.id === userMsgId ? { ...m, status: 'failed', error: errMsg } : m
        )
      );
    } finally {
      setSending(false);
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 150);
    }
  };

  const retryFailedMessage = (msg) => {
    setMessages((prev) => prev.filter((m) => m.id !== msg.id));
    sendQuestion(msg.text);
  };

  const renderMessage = ({ item }) => {
    const isUser = item.sender === 'user';

    if (isUser) {
      return (
        <View style={styles.userRow}>
          <View style={styles.userBubble}>
            <Text style={styles.userText}>{item.text}</Text>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>
                {item.status === 'sending'
                  ? 'Querying registry...'
                  : item.status === 'failed'
                  ? 'Failed ✗'
                  : 'Delivered ✓'}
              </Text>
              {item.status === 'failed' && (
                <TouchableOpacity onPress={() => retryFailedMessage(item)} style={{ marginLeft: 8 }}>
                  <Text style={styles.retryLink}>Retry</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.aiRow}>
        <View style={styles.aiAvatar}>
          <Ionicons name="sparkles" size={16} color="#FFFFFF" />
        </View>
        <View style={styles.aiBubble}>
          <Text style={styles.aiText}>{item.text}</Text>

          {item.dataPoints && item.dataPoints.length > 0 && (
            <View style={styles.dataPointsBox}>
              {item.dataPoints.map((dp, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.dataPointRow,
                    idx === item.dataPoints.length - 1 && { borderBottomWidth: 0 },
                  ]}
                >
                  <Text style={styles.dpLabel}>{dp.label}</Text>
                  <Text style={styles.dpValue}>{dp.value}</Text>
                </View>
              ))}
            </View>
          )}

          {item.scopeLabel && (
            <View style={styles.scopeFooter}>
              <Ionicons name="shield-checkmark-outline" size={11} color={COLORS.primary} style={{ marginRight: 4 }} />
              <Text style={styles.scopeFooterText}>{item.scopeLabel}</Text>
            </View>
          )}

          {item.followUps && item.followUps.length > 0 && (
            <View style={styles.followUpsWrap}>
              {item.followUps.map((fq, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.followUpChip}
                  onPress={() => sendQuestion(fq)}
                  disabled={sending}
                >
                  <Text style={styles.followUpText}>{fq}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <Header
        title={t('askAiTitle')}
        subtitle={t('askAiSub')}
        showNotification={false}
      />

      {/* Back + Scope Strip */}
      <View style={styles.scopeBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={16} color={COLORS.primary} />
          <Text style={styles.backText}>Dashboard</Text>
        </TouchableOpacity>
        <Text style={styles.scopeText} numberOfLines={1}>
          {getInitialScopeText()}
        </Text>
      </View>

      {/* Messages List */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.chatContent}
        showsVerticalScrollIndicator={false}
      />

      {/* Typing / In-Flight Indicator */}
      {sending && (
        <View style={styles.typingBar}>
          <ActivityIndicator size="small" color={COLORS.primary} style={{ marginRight: 8 }} />
          <Text style={styles.typingText}>Analyzing authorized PostgreSQL metrics...</Text>
        </View>
      )}

      {/* Pinned Input Bar */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="Ask about OPD, pending reports, beds, vaccines..."
          placeholderTextColor={COLORS.textMuted}
          value={inputText}
          onChangeText={setInputText}
          onSubmitEditing={() => sendQuestion()}
          returnKeyType="send"
          editable={!sending}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!inputText.trim() || sending) && styles.sendBtnDisabled]}
          onPress={() => sendQuestion()}
          disabled={!inputText.trim() || sending}
        >
          <Ionicons name="send" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scopeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.primary + '25',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
  },
  backText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
    marginLeft: 4,
  },
  scopeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primaryDark,
    flex: 1,
    textAlign: 'right',
  },
  chatContent: {
    padding: 14,
    paddingBottom: 20,
  },
  userRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 12,
  },
  userBubble: {
    maxWidth: '80%',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    borderBottomRightRadius: 4,
    padding: 12,
    ...SHADOWS.sm,
  },
  userText: {
    fontSize: 13,
    color: '#FFFFFF',
    lineHeight: 18,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 4,
  },
  statusLabel: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  retryLink: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FEF3C7',
    textDecorationLine: 'underline',
  },
  aiRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  aiAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    marginTop: 2,
  },
  aiBubble: {
    maxWidth: '84%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderTopLeftRadius: 4,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  aiText: {
    fontSize: 13,
    color: COLORS.text,
    lineHeight: 19,
  },
  dataPointsBox: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 10,
    marginTop: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dataPointRow: {
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  dpLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.text,
  },
  dpValue: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 2,
  },
  scopeFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  scopeFooterText: {
    fontSize: 10,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  followUpsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  followUpChip: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.primary + '30',
  },
  followUpText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primaryDark,
  },
  typingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: COLORS.primaryLight,
  },
  typingText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    paddingHorizontal: 14,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.full,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.5,
  },
});
