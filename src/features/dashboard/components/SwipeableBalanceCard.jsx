import React, { useRef } from "react";
import {
  Animated,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

const REVEAL_OFFSET = -92;

export default function SwipeableBalanceCard({
  theme,
  totalBalanceFormatted,
  includeVaultInNet,
  hideBalances,
  onToggleHideBalances,
  onUnlockVault,
}) {
  const translateX = useRef(new Animated.Value(0)).current;
  const isOpenRef = useRef(false);

  const snapTo = (toValue) => {
    const opening = toValue !== 0;
    isOpenRef.current = opening;
    Animated.spring(translateX, {
      toValue,
      useNativeDriver: true,
      speed: 22,
      bounciness: 5,
    }).start();
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return (
          Math.abs(gestureState.dx) > 10 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.5
        );
      },
      onPanResponderMove: (_, gestureState) => {
        const base = isOpenRef.current ? REVEAL_OFFSET : 0;
        const nextX = Math.max(
          REVEAL_OFFSET - 14,
          Math.min(0, base + gestureState.dx)
        );
        translateX.setValue(nextX);
      },
      onPanResponderRelease: (_, gestureState) => {
        if (!isOpenRef.current && gestureState.dx < -38) {
          snapTo(REVEAL_OFFSET);
        } else if (isOpenRef.current && gestureState.dx > 28) {
          snapTo(0);
        } else {
          snapTo(isOpenRef.current ? REVEAL_OFFSET : 0);
        }
      },
      onPanResponderTerminate: () => {
        snapTo(isOpenRef.current ? REVEAL_OFFSET : 0);
      },
    })
  ).current;

  const handleUnlockPress = () => {
    snapTo(0);
    onUnlockVault?.();
  };

  return (
    <View style={styles.wrapper}>
      {/* Recessed Vault Lock Slot — hidden behind the right edge */}
      <View
        style={[
          styles.vaultSlotBehind,
          {
            backgroundColor: theme.cardBg,
            borderColor: theme.border,
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.unlockLatchBtn,
            { backgroundColor: theme.primary },
          ]}
          onPress={handleUnlockPress}
          activeOpacity={0.85}
        >
          <Ionicons name="lock-closed" size={16} color="#FFFFFF" />
          <Text style={styles.unlockLabel}>Vault</Text>
          <Text style={styles.unlockSubLabel}>Unlock</Text>
        </TouchableOpacity>
      </View>

      {/* Foreground Swipeable Balance Card (Stealth — no Vault hints) */}
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.summaryCard,
          {
            backgroundColor: theme.cardBg,
            borderColor: theme.border,
            borderLeftColor: theme.primary || "#8B5CF6",
            transform: [{ translateX }],
          },
        ]}
      >
        <View style={styles.summaryHeaderRow}>
          <Text style={[styles.summaryLabel, { color: theme.subText }]}>
            {includeVaultInNet ? "Total Net Balance" : "Spendable Net Balance"}
          </Text>

          <TouchableOpacity
            onPress={onToggleHideBalances}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons
              name={hideBalances ? "eye-off-outline" : "eye-outline"}
              size={18}
              color={theme.subText}
            />
          </TouchableOpacity>
        </View>

        <Text style={[styles.summaryAmount, { color: theme.text }]}>
          {hideBalances ? "₱ ••••••" : totalBalanceFormatted}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 14,
    borderRadius: 12,
    overflow: "hidden",
    position: "relative",
  },
  vaultSlotBehind: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 0,
    width: 108,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "flex-end",
    paddingRight: 8,
    zIndex: 1,
  },
  unlockLatchBtn: {
    width: 76,
    height: "80%",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    gap: 2,
  },
  unlockLabel: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  unlockSubLabel: {
    color: "rgba(255, 255, 255, 0.85)",
    fontSize: 9,
    fontWeight: "600",
  },
  summaryCard: {
    padding: 18,
    borderRadius: 12,
    borderLeftWidth: 3,
    borderWidth: 1,
    zIndex: 2,
    elevation: 2,
  },
  summaryHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 11,
    textTransform: "uppercase",
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  summaryAmount: {
    fontSize: 24,
    fontWeight: "700",
  },
});