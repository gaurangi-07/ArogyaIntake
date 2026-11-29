import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../utils/theme';
import { mediaService } from '../services/mediaService';
import { Button } from './Button';

export const DocumentAttachmentCard = ({
  attachment,
  onAttachmentChange,
  title = 'Supporting Verification Evidence',
  subtitle = 'Attach photo of physical admission register or doctor certification for CDMO review.',
}) => {
  const [fullscreenVisible, setFullscreenVisible] = useState(false);

  const handleCaptureCamera = async () => {
    const file = await mediaService.captureDocumentPhoto();
    if (file) {
      onAttachmentChange(file);
    }
  };

  const handlePickGallery = async () => {
    const file = await mediaService.pickDocumentFromGallery();
    if (file) {
      onAttachmentChange(file);
    }
  };

  const handleRemove = () => {
    Alert.alert(
      'Remove Attachment',
      'Are you sure you want to remove this attached register photo?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => onAttachmentChange(null) },
      ]
    );
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Ionicons name="camera" size={20} color={COLORS.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
      </View>

      {!attachment ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="document-attach-outline" size={36} color={COLORS.textMuted} />
          <Text style={styles.emptyText}>No register photo attached yet</Text>
          <View style={styles.btnRow}>
            <Button
              title="Take Photo"
              icon="camera-outline"
              variant="primary"
              size="small"
              onPress={handleCaptureCamera}
              style={{ flex: 1, marginRight: 8 }}
            />
            <Button
              title="Photo Gallery"
              icon="images-outline"
              variant="outline"
              size="small"
              onPress={handlePickGallery}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      ) : (
        <View style={styles.previewContainer}>
          <TouchableOpacity
            style={styles.imageWrapper}
            onPress={() => setFullscreenVisible(true)}
            activeOpacity={0.8}
          >
            <Image source={{ uri: attachment.localUri }} style={styles.previewImage} />
            <View style={styles.zoomOverlay}>
              <Ionicons name="expand" size={16} color="#FFFFFF" />
            </View>
          </TouchableOpacity>

          <View style={styles.detailsCol}>
            <Text style={styles.fileName} numberOfLines={1}>
              {attachment.fileName || 'Register_Evidence.jpg'}
            </Text>
            <Text style={styles.fileMeta}>
              Local Ref: file://...
            </Text>
            <Text style={styles.timestamp}>
              Captured: {new Date(attachment.capturedAt).toLocaleTimeString()}
            </Text>

            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.actionBtn} onPress={handleCaptureCamera}>
                <Ionicons name="camera-reverse" size={14} color={COLORS.primary} />
                <Text style={styles.actionText}>Retake</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, { marginLeft: 12 }]} onPress={handleRemove}>
                <Ionicons name="trash-outline" size={14} color={COLORS.error} />
                <Text style={[styles.actionText, { color: COLORS.error }]}>Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Fullscreen Preview Modal */}
      {attachment && (
        <Modal
          visible={fullscreenVisible}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setFullscreenVisible(false)}
        >
          <View style={styles.fullscreenOverlay}>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => setFullscreenVisible(false)}
            >
              <Ionicons name="close" size={28} color="#FFFFFF" />
            </TouchableOpacity>
            <Image
              source={{ uri: attachment.localUri }}
              style={styles.fullscreenImage}
              resizeMode="contain"
            />
            <Text style={styles.fullscreenCaption}>
              Evidence Document: {attachment.fileName}
            </Text>
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
    ...SHADOWS.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  emptyContainer: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
  },
  emptyText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 6,
    marginBottom: 12,
  },
  btnRow: {
    flexDirection: 'row',
    width: '100%',
  },
  previewContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  imageWrapper: {
    width: 76,
    height: 76,
    borderRadius: RADIUS.sm,
    overflow: 'hidden',
    position: 'relative',
    marginRight: 12,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  zoomOverlay: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 10,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsCol: {
    flex: 1,
  },
  fileName: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  fileMeta: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  timestamp: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    marginTop: 8,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    marginLeft: 4,
  },
  fullscreenOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  closeBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
  },
  fullscreenImage: {
    width: '100%',
    height: '75%',
  },
  fullscreenCaption: {
    color: '#FFFFFF',
    fontSize: 12,
    marginTop: 16,
    textAlign: 'center',
  },
});
