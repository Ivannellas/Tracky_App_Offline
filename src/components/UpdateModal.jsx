import React, { useState, useEffect, useRef, useContext } from 'react';
import { StyleSheet, Text, View, Modal, TouchableOpacity, Animated, Easing } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeContext } from '../context/ThemeContext';
import { downloadAndInstallApk } from '../api/updateChecker';

const FINANCIAL_MICRO_TIPS = [
  'Tip: Pay yourself first on payday before daily spending starts.',
  'Tip: Pause 24 hours on unplanned buys over ₱500.',
  'Tip: Small daily extras like snacks or delivery add up fast.',
  'Tip: Check your remaining window budget before dining out.',
  'Tip: Keep an emergency buffer separate from everyday wallet cash.',
  'Fact: Small recurring leaks often hide in delivery fees and add-ons.',
];

function getStageCaption(percent, isComplete) {
  if (isComplete) return 'Ready!';
  if (percent < 20) return 'Starting...';
  if (percent < 50) return 'Building momentum...';
  if (percent < 80) return 'Halfway & rolling...';
  return 'Almost there...';
}

export default function UpdateModal({ visible, updateInfo, currentVersion, onClose }) {
  const { theme } = useContext(ThemeContext);
  const [isDownloading, setIsDownloading] = useState(false);
  const [progress, setProgress] = useState(0); // 0 to 1
  const [errorMessage, setErrorMessage] = useState('');
  const [trackWidth, setTrackWidth] = useState(260);
  const [tipIndex, setTipIndex] = useState(0);
  const [vaultTaps, setVaultTaps] = useState(0);

  const animatedRatio = useRef(new Animated.Value(0)).current;
  const vaultScale = useRef(new Animated.Value(1)).current;
  const sparkleOpacity = useRef(new Animated.Value(0)).current;
  const tipOpacity = useRef(new Animated.Value(1)).current;
  const popTranslateY = useRef(new Animated.Value(0)).current;
  const popOpacity = useRef(new Animated.Value(0)).current;
  const lastMilestoneRef = useRef(0);

  const percent = Math.max(0, Math.min(100, Math.round(progress * 100)));
  const isComplete = percent >= 100;

  const triggerVaultBounce = (withFloatingPop = false) => {
    Animated.sequence([
      Animated.spring(vaultScale, {
        toValue: 1.22,
        friction: 4,
        tension: 170,
        useNativeDriver: true,
      }),
      Animated.spring(vaultScale, {
        toValue: 1,
        friction: 5,
        tension: 120,
        useNativeDriver: true,
      }),
    ]).start();

    if (withFloatingPop) {
      popTranslateY.setValue(0);
      popOpacity.setValue(1);
      Animated.parallel([
        Animated.timing(popTranslateY, {
          toValue: -18,
          duration: 520,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(popOpacity, {
          toValue: 0,
          duration: 520,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start();
    }
  };

  useEffect(() => {
    if (!visible) {
      setIsDownloading(false);
      setProgress(0);
      setErrorMessage('');
      setTipIndex(0);
      setVaultTaps(0);
      lastMilestoneRef.current = 0;
      animatedRatio.setValue(0);
      vaultScale.setValue(1);
      sparkleOpacity.setValue(0);
      tipOpacity.setValue(1);
      popTranslateY.setValue(0);
      popOpacity.setValue(0);
    }
  }, [visible, animatedRatio, vaultScale, sparkleOpacity, tipOpacity, popTranslateY, popOpacity]);

  useEffect(() => {
    if (!isDownloading) return undefined;

    const clampedRatio = Math.max(0, Math.min(1, Number(progress) || 0));
    const currentPercent = Math.round(clampedRatio * 100);

    Animated.timing(animatedRatio, {
      toValue: clampedRatio,
      duration: 160,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start();

    // Bounce the mini vault every ~15% milestone or when hitting 100%
    const milestone = Math.floor(currentPercent / 15);
    if (milestone > lastMilestoneRef.current || currentPercent >= 100) {
      lastMilestoneRef.current = milestone;
      triggerVaultBounce(currentPercent >= 100);
    }

    if (currentPercent >= 100) {
      Animated.sequence([
        Animated.timing(sparkleOpacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.delay(800),
        Animated.timing(sparkleOpacity, {
          toValue: 0.7,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      sparkleOpacity.setValue(0);
    }
  }, [progress, isDownloading, animatedRatio, sparkleOpacity]);

  useEffect(() => {
    if (!isDownloading || isComplete) return undefined;

    const interval = setInterval(() => {
      Animated.timing(tipOpacity, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }).start(() => {
        setTipIndex((prev) => (prev + 1) % FINANCIAL_MICRO_TIPS.length);
        Animated.timing(tipOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }).start();
      });
    }, 3500);

    return () => clearInterval(interval);
  }, [isDownloading, isComplete, tipOpacity]);

  if (!updateInfo) return null;

  const handleVaultPress = () => {
    setVaultTaps((prev) => prev + 1);
    triggerVaultBounce(true);
  };

  const handleStartUpdate = async () => {
    if (isDownloading) return;
    setErrorMessage('');
    setIsDownloading(true);
    setProgress(0);
    setVaultTaps(0);
    lastMilestoneRef.current = 0;
    animatedRatio.setValue(0);

    const result = await downloadAndInstallApk(updateInfo.apkUrl, (ratio) => {
      setProgress(ratio);
    });

    setIsDownloading(false);

    if (result.ok) {
      onClose();
    } else {
      setErrorMessage(result.message || 'Unable to install update.');
    }
  };

  const coinSize = 22;
  const safeTrackWidth = Math.max(240, trackWidth);
  const maxTravel = Math.max(0, safeTrackWidth - coinSize);

  const barWidth = animatedRatio.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const coinTranslateX = animatedRatio.interpolate({
    inputRange: [0, 1],
    outputRange: [0, maxTravel],
  });

  const coinRotate = animatedRatio.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '720deg'],
  });

  const stageCaption = getStageCaption(percent, isComplete);

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={() => {
        if (!isDownloading) onClose();
      }}
    >
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: theme.cardBg, borderColor: theme.border }]}>
          <View style={[styles.iconBadge, { backgroundColor: 'rgba(139, 92, 246, 0.15)' }]}>
            <Ionicons name="cloud-download-outline" size={28} color={theme.primary} />
          </View>

          <View style={[styles.versionPill, { backgroundColor: 'rgba(16, 185, 129, 0.14)' }]}>
            <Text style={styles.versionPillText}>
              v{updateInfo.versionName} Available
            </Text>
          </View>

          <Text style={[styles.title, { color: theme.text }]}>New Trackly Update</Text>

          {currentVersion?.versionName && (
            <Text style={[styles.subMeta, { color: theme.subText }]}>
              Current: v{currentVersion.versionName} → New: v{updateInfo.versionName}
            </Text>
          )}

          {!!updateInfo.releaseNotes && (
            <View style={[styles.notesBox, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
              <Text style={[styles.notesLabel, { color: theme.subText }]}>WHAT'S NEW</Text>
              <Text style={[styles.notesText, { color: theme.text }]}>
                {updateInfo.releaseNotes}
              </Text>
            </View>
          )}

          {isDownloading && (
            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <View style={styles.statusLeft}>
                  <Text style={[styles.progressLabel, { color: isComplete ? '#10B981' : theme.text }]}>
                    {isComplete ? 'Update Ready!' : 'Downloading APK...'}
                  </Text>
                  <Text style={[styles.progressPercent, { color: isComplete ? '#10B981' : theme.primary }]}>
                    {percent}%
                  </Text>
                  <Text style={[styles.stageTag, { color: theme.subText }]}>
                    · {stageCaption}
                  </Text>
                </View>

                <View style={styles.vaultContainer}>
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.floatingPop,
                      {
                        opacity: popOpacity,
                        transform: [{ translateY: popTranslateY }],
                      },
                    ]}
                  >
                    <Text style={styles.floatingPopText}>+₱</Text>
                  </Animated.View>

                  <TouchableOpacity
                    onPress={handleVaultPress}
                    activeOpacity={0.8}
                    accessibilityLabel="Tap vault badge"
                  >
                    <Animated.View
                      style={[
                        styles.vaultBadge,
                        {
                          backgroundColor: isComplete ? 'rgba(16, 185, 129, 0.16)' : theme.inputBg,
                          borderColor: isComplete ? '#10B981' : theme.border,
                          transform: [{ scale: vaultScale }],
                        },
                      ]}
                    >
                      <Ionicons
                        name={isComplete ? 'checkmark-circle' : 'wallet-outline'}
                        size={15}
                        color={isComplete ? '#10B981' : theme.primary}
                      />
                    </Animated.View>
                  </TouchableOpacity>

                  {vaultTaps > 0 && !isComplete && (
                    <Text style={[styles.tapCounter, { color: theme.subText }]}>
                      x{vaultTaps}
                    </Text>
                  )}

                  <Animated.View
                    pointerEvents="none"
                    style={[styles.sparkleBadge, { opacity: sparkleOpacity }]}
                  >
                    <Ionicons name="sparkles" size={12} color="#F59E0B" />
                  </Animated.View>
                </View>
              </View>

              <View
                style={[styles.progressTrack, { backgroundColor: theme.inputBg }]}
                onLayout={(e) => {
                  const w = e.nativeEvent.layout.width;
                  if (w > 0) setTrackWidth(w);
                }}
              >
                <Animated.View
                  style={[
                    styles.progressFill,
                    {
                      backgroundColor: isComplete ? '#10B981' : theme.primary,
                      width: barWidth,
                    },
                  ]}
                />

                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.rollingCoin,
                    {
                      width: coinSize,
                      height: coinSize,
                      borderRadius: coinSize / 2,
                      backgroundColor: isComplete ? '#10B981' : '#F59E0B',
                      borderColor: isComplete ? '#D1FAE5' : '#FEF3C7',
                      transform: [{ translateX: coinTranslateX }, { rotate: coinRotate }],
                    },
                  ]}
                >
                  <Text style={styles.coinSymbol}>₱</Text>
                </Animated.View>
              </View>

              <Animated.View style={[styles.tipContainer, { opacity: isComplete ? 1 : tipOpacity }]}>
                <Text style={[styles.tipText, { color: theme.subText }]} numberOfLines={2}>
                  {isComplete
                    ? 'Launching installer—your Trackly data stays safe.'
                    : FINANCIAL_MICRO_TIPS[tipIndex]}
                </Text>
              </Animated.View>
            </View>
          )}

          {!!errorMessage && (
            <Text style={styles.errorText}>{errorMessage}</Text>
          )}

          <View style={styles.buttonRow}>
            {!isDownloading && (
              <TouchableOpacity
                style={[styles.laterBtn, { backgroundColor: theme.inputBg, borderColor: theme.border }]}
                onPress={onClose}
                activeOpacity={0.8}
              >
                <Text style={[styles.laterText, { color: theme.text }]}>Later</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[
                styles.updateBtn,
                {
                  backgroundColor: isComplete ? '#10B981' : theme.primary,
                  opacity: isDownloading ? 0.85 : 1,
                },
              ]}
              onPress={handleStartUpdate}
              disabled={isDownloading}
              activeOpacity={0.85}
            >
              <Text style={styles.updateText}>
                {isDownloading
                  ? isComplete
                    ? 'Installing...'
                    : `Downloading (${percent}%)`
                  : 'Update Now'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.68)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    alignItems: 'center',
    elevation: 6,
  },
  iconBadge: {
    width: 54,
    height: 54,
    borderRadius: 27,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  versionPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 8,
  },
  versionPillText: {
    color: '#10B981',
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  subMeta: {
    fontSize: 11,
    marginTop: 2,
    marginBottom: 14,
  },
  notesBox: {
    width: '100%',
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginBottom: 16,
  },
  notesLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  notesText: {
    fontSize: 12,
    lineHeight: 18,
  },
  progressSection: {
    width: '100%',
    minWidth: 240,
    marginBottom: 16,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
    flexShrink: 1,
    flexWrap: 'wrap',
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  progressPercent: {
    fontSize: 12,
    fontWeight: '700',
  },
  stageTag: {
    fontSize: 10.5,
    fontWeight: '500',
  },
  vaultContainer: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 8,
  },
  vaultBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tapCounter: {
    fontSize: 10,
    fontWeight: '700',
  },
  floatingPop: {
    position: 'absolute',
    top: -10,
    left: 4,
    zIndex: 4,
  },
  floatingPopText: {
    color: '#F59E0B',
    fontSize: 11,
    fontWeight: '800',
  },
  sparkleBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
  },
  progressTrack: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    justifyContent: 'center',
    overflow: 'visible',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    zIndex: 1,
  },
  rollingCoin: {
    position: 'absolute',
    left: 0,
    zIndex: 2,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  coinSymbol: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    lineHeight: 13,
  },
  tipContainer: {
    minHeight: 28,
    justifyContent: 'center',
    marginTop: 10,
  },
  tipText: {
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'center',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 11,
    textAlign: 'center',
    marginBottom: 12,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  laterBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  laterText: {
    fontSize: 13,
    fontWeight: '600',
  },
  updateBtn: {
    flex: 1.4,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  updateText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});