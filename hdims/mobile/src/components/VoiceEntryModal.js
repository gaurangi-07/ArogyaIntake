import React, { useState, useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { COLORS, RADIUS, SHADOWS } from '../utils/theme';
import { Button } from './Button';
import { parseVoiceTranscript } from '../utils/voiceParser';
import { useLanguage } from '../context/LanguageContext';

export const VoiceEntryModal = ({ visible, onClose, onApplyFields, onApplyAndSaveDraft }) => {
  const { language, t, toggleLanguage } = useLanguage();
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [extractedItems, setExtractedItems] = useState([]);
  const [speechError, setSpeechError] = useState('');
  const recognitionRef = useRef(null);

  useEffect(() => {
    if (!visible) {
      stopListening();
    }
  }, [visible]);

  // Re-parse automatically whenever transcript changes
  useEffect(() => {
    if (transcript.trim()) {
      const { matchedItems } = parseVoiceTranscript(transcript, language);
      setExtractedItems(matchedItems);
    } else {
      setExtractedItems([]);
    }
  }, [transcript, language]);

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // ignore
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  };

  const startListening = async () => {
    setSpeechError('');

    // Web Speech API (Chrome / Edge / Safari)
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) {
        setSpeechError(
          language === 'hi'
            ? 'इस ब्राउज़र में लाइव स्पीच रिकग्निशन उपलब्ध नहीं है। आप नीचे टेक्स्ट टाइप या उदाहरण टेस्ट कर सकते हैं।'
            : 'Live Speech Recognition is not supported in this browser. You can type/edit the transcript below or use the sample.'
        );
        return;
      }

      try {
        const recognition = new SpeechRecognition();
        recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
        recognition.interimResults = true;
        recognition.continuous = false;

        recognition.onstart = () => {
          setIsListening(true);
        };

        recognition.onresult = (event) => {
          let fullText = '';
          for (let i = 0; i < event.results.length; i++) {
            fullText += event.results[i][0].transcript + ' ';
          }
          setTranscript(fullText.trim());
        };

        recognition.onerror = (event) => {
          setIsListening(false);
          if (event.error === 'not-allowed') {
            setSpeechError(
              language === 'hi'
                ? 'माइक्रोफोन की अनुमति अस्वीकार की गई। कृपया ब्राउज़र सेटिंग्स में अनुमति दें।'
                : 'Microphone permission denied. Please enable microphone access in browser settings.'
            );
          } else {
            setSpeechError(`Speech error: ${event.error}. You can edit the transcript manually.`);
          }
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = recognition;
        recognition.start();
        return;
      } catch (err) {
        setIsListening(false);
        setSpeechError('Could not start speech recognition.');
        return;
      }
    }

    // Native Mobile (Expo Go iOS / Android): Request Microphone Permission via expo-av
    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          language === 'hi' ? 'माइक्रोफोन अनुमति आवश्यक है' : 'Microphone Permission Required',
          language === 'hi'
            ? 'वॉइस एंट्री के लिए कृपया माइक्रोफोन की अनुमति दें।'
            : 'HDIMS needs microphone permission for voice-assisted data entry.',
          [{ text: 'OK' }]
        );
        return;
      }

      setIsListening(true);
      setSpeechError(
        language === 'hi'
          ? 'माइक्रोफोन अनुमति प्राप्त! Expo Go में सीधे डिक्टेशन या कीबोर्ड वॉइस-माइक का उपयोग करें, या उदाहरण टेस्ट करें।'
          : 'Microphone permission granted! Use your keyboard mic dictation below or tap "Try Sample Voice Input" to test automatic extraction.'
      );
    } catch (e) {
      setSpeechError('Microphone check failed. You can still type or paste speech text below.');
    }
  };

  const handleLoadSample = () => {
    setSpeechError('');
    if (language === 'hi') {
      setTranscript('आज ओपीडी मरीज 150, आईपीडी भर्ती 35, इमरजेंसी केस 12, कुल बेड 200 और भरे बेड 140 हैं।');
    } else {
      setTranscript("Today's OPD patients are 150, IPD admissions are 35 and emergency cases are 12.");
    }
  };

  const updateExtractedValue = (key, val) => {
    const clean = val.replace(/[^0-9]/g, '');
    setExtractedItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, value: clean } : item))
    );
  };

  const removeExtractedItem = (key) => {
    setExtractedItems((prev) => prev.filter((item) => item.key !== key));
  };

  const buildSelectedMap = () => {
    const map = {};
    for (const item of extractedItems) {
      if (item.value !== '') {
        map[item.key] = item.value;
      }
    }
    return map;
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <View style={styles.micBadge}>
                <Ionicons name="mic" size={18} color="#FFFFFF" />
              </View>
              <Text style={styles.title}>{t('voiceModalTitle')}</Text>
            </View>

            <TouchableOpacity style={styles.langToggle} onPress={toggleLanguage}>
              <Text style={styles.langToggleText}>
                {language === 'hi' ? 'हिं → EN' : 'EN → हिं'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={onClose} style={{ marginLeft: 10 }}>
              <Ionicons name="close" size={24} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* Mic Control Box */}
            <View style={styles.micBox}>
              <TouchableOpacity
                style={[styles.micCircle, isListening && styles.micCircleActive]}
                onPress={isListening ? stopListening : startListening}
                activeOpacity={0.8}
              >
                {isListening ? (
                  <ActivityIndicator size="large" color="#FFFFFF" />
                ) : (
                  <Ionicons name="mic" size={32} color="#FFFFFF" />
                )}
              </TouchableOpacity>

              <Text style={styles.micStatusText}>
                {isListening ? t('voiceListening') : t('voiceTapToSpeak')}
              </Text>

              <TouchableOpacity style={styles.sampleLinkBtn} onPress={handleLoadSample}>
                <Ionicons name="sparkles-outline" size={14} color={COLORS.primary} style={{ marginRight: 4 }} />
                <Text style={styles.sampleLinkText}>{t('voiceTrySample')}</Text>
              </TouchableOpacity>
            </View>

            {speechError ? (
              <View style={styles.infoBanner}>
                <Ionicons name="information-circle" size={16} color="#D97706" style={{ marginRight: 6 }} />
                <Text style={styles.infoBannerText}>{speechError}</Text>
              </View>
            ) : null}

            {/* Speech Transcript Input */}
            <Text style={styles.label}>{t('voiceTranscriptLabel')}</Text>
            <TextInput
              style={styles.transcriptInput}
              multiline
              value={transcript}
              onChangeText={setTranscript}
              placeholder={t('voiceTranscriptPlaceholder')}
              placeholderTextColor={COLORS.textMuted}
            />

            {/* Step 4: Verification Section */}
            <View style={styles.verifySection}>
              <Text style={styles.verifyTitle}>
                {t('voiceVerifyTitle')} ({extractedItems.length})
              </Text>
              <Text style={styles.verifySub}>{t('voiceVerifySub')}</Text>

              {extractedItems.length === 0 ? (
                <View style={styles.emptyExtract}>
                  <Text style={styles.emptyExtractText}>{t('voiceNoFields')}</Text>
                </View>
              ) : (
                extractedItems.map((item) => (
                  <View key={item.key} style={styles.extractedRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.extractedLabel}>{item.label}</Text>
                      <Text style={styles.extractedSection}>
                        {t('sectionOf')} {item.section}
                      </Text>
                    </View>
                    <TextInput
                      style={styles.extractedInput}
                      value={item.value}
                      onChangeText={(v) => updateExtractedValue(item.key, v)}
                      keyboardType="numeric"
                    />
                    <TouchableOpacity
                      onPress={() => removeExtractedItem(item.key)}
                      style={{ marginLeft: 8 }}
                    >
                      <Ionicons name="close-circle" size={20} color={COLORS.error} />
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </View>
          </ScrollView>

          {/* Footer Action Buttons */}
          <View style={styles.footerBtns}>
            <Button
              title={t('voiceApplyBtn')}
              variant="outline"
              disabled={extractedItems.length === 0}
              onPress={() => {
                onApplyFields(buildSelectedMap());
                onClose();
              }}
              style={{ flex: 1, marginRight: 8 }}
            />
            <Button
              title={t('voiceApplySaveBtn')}
              variant="primary"
              disabled={extractedItems.length === 0}
              onPress={() => {
                onApplyAndSaveDraft(buildSelectedMap());
                onClose();
              }}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: 20,
    maxHeight: '90%',
    ...SHADOWS.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    marginBottom: 14,
  },
  micBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  langToggle: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  langToggleText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
  },
  micBox: {
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  micCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    ...SHADOWS.md,
  },
  micCircleActive: {
    backgroundColor: COLORS.error,
  },
  micStatusText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
  },
  sampleLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primaryLight,
  },
  sampleLinkText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    padding: 10,
    borderRadius: RADIUS.md,
    marginBottom: 12,
  },
  infoBannerText: {
    fontSize: 11,
    color: '#92400E',
    flex: 1,
    lineHeight: 15,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  transcriptInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 12,
    fontSize: 13,
    color: COLORS.text,
    minHeight: 74,
    textAlignVertical: 'top',
    marginBottom: 14,
  },
  verifySection: {
    marginBottom: 14,
  },
  verifyTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  verifySub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginBottom: 10,
  },
  emptyExtract: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
  },
  emptyExtractText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  extractedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight + '60',
    borderRadius: RADIUS.md,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.primary + '30',
    marginBottom: 8,
  },
  extractedLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  extractedSection: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  extractedInput: {
    width: 76,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 8,
    paddingVertical: 5,
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
    textAlign: 'center',
  },
  footerBtns: {
    flexDirection: 'row',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
});
