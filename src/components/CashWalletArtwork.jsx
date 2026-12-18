import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";

export default function CashWalletArtwork({
  peekAnim: externalPeekAnim,
  autoAnimate = true,
}) {
  const internalAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (externalPeekAnim || !autoAnimate) return;

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(internalAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
        Animated.timing(internalAnim, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.delay(2600),
      ])
    );

    loop.start();
    return () => loop.stop();
  }, [externalPeekAnim, autoAnimate, internalAnim]);

  const progress =
    externalPeekAnim ||
    internalAnim.interpolate({
      inputRange: [0, 0.45, 0.65, 1],
      outputRange: [0, 1, 1, 0],
    });

  const bill1000TranslateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -6],
  });
  const bill1000Rotate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["-8deg", "-12deg"],
  });

  const bill500TranslateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -8],
  });
  const bill500Rotate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["1deg", "2deg"],
  });

  const bill100TranslateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -5],
  });
  const bill100Rotate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["10deg", "14deg"],
  });

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* Outer Leather Back-Shell Stitching */}
      <View style={styles.walletBackStitch} />

      {/* Back Bill: ₱100 NGC Violet Note */}
      <Animated.View
        style={[
          styles.pesoBill100,
          {
            transform: [
              { translateY: bill100TranslateY },
              { rotate: bill100Rotate },
            ],
          },
        ]}
      >
        <View style={styles.pesoBodyLight100} />
        <View style={styles.pesoGuillocheWave100} />
        <View style={styles.pesoInnerFrame} />
        <View style={styles.pesoSecurityStrip}>
          <View style={styles.pesoThreadDash} />
          <View style={styles.pesoThreadDash} />
          <View style={styles.pesoThreadDash} />
        </View>
        <Text style={styles.pesoCornerDenom100}>100</Text>
      </Animated.View>

      {/* Middle Bill: ₱500 NGC Ochre-Gold Note */}
      <Animated.View
        style={[
          styles.pesoBill500,
          {
            transform: [
              { translateY: bill500TranslateY },
              { rotate: bill500Rotate },
            ],
          },
        ]}
      >
        <View style={styles.pesoBodyLight500} />
        <View style={styles.pesoGuillocheWave500} />
        <View style={styles.pesoInnerFrame} />
        <View style={styles.pesoSecurityStrip}>
          <View style={styles.pesoThreadDash} />
          <View style={styles.pesoThreadDash} />
          <View style={styles.pesoThreadDash} />
        </View>
        <Text style={styles.pesoCornerDenom500}>500</Text>
      </Animated.View>

      {/* Front Bill: ₱1000 Polymer Sky-Blue Note */}
      <Animated.View
        style={[
          styles.pesoBill1000,
          {
            transform: [
              { translateY: bill1000TranslateY },
              { rotate: bill1000Rotate },
            ],
          },
        ]}
      >
        <View style={styles.pesoBodyLight1000} />
        <View style={styles.pesoGuillocheWave1000} />

        {/* Left Cream Serial Margin */}
        <View style={styles.pesoLeftPaperEdge}>
          <Text style={styles.pesoVerticalSerial} numberOfLines={1}>
            AA996234
          </Text>
        </View>

        <View style={styles.pesoInnerFrameWithMargin} />

        <Text style={styles.pesoHeaderRepublic} numberOfLines={1}>
          REPUBLIKA NG PILIPINAS
        </Text>

        {/* Baybayin Watermark Emblem */}
        <View style={styles.pesoSealCircle}>
          <Text style={styles.pesoBaybayinGlyph}>ᜉᜒ</Text>
        </View>

        {/* Clear Polymer Window */}
        <View style={styles.pesoPolymerClearWindow}>
          <View style={styles.pesoPolymerRosette} />
        </View>

        {/* Segmented Holographic Security Thread */}
        <View style={styles.pesoSecurityStrip}>
          <View style={styles.pesoThreadDash} />
          <View style={styles.pesoThreadDash} />
          <View style={styles.pesoThreadDash} />
          <View style={styles.pesoThreadDash} />
        </View>

        <Text style={styles.pesoCornerDenom1000}>1000</Text>
      </Animated.View>

      {/* Front Stitched Obsidian Leather Pocket Flap */}
      <View style={styles.walletFrontPocket}>
        <View style={styles.walletPocketTopRim} />
        <View style={styles.walletPocketStitch} />
        <View style={styles.walletThumbNotch} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  walletBackStitch: {
    position: "absolute",
    top: 4,
    left: 4,
    right: 4,
    bottom: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "rgba(148, 163, 184, 0.32)",
  },
  pesoBill100: {
    position: "absolute",
    top: 25,
    right: 9,
    width: 80,
    height: 62,
    borderRadius: 4,
    backgroundColor: "#6D28D9",
    borderWidth: 1,
    borderColor: "#FAF5FF",
    transform: [{ rotate: "10deg" }],
    overflow: "hidden",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: -1, height: 1 },
    shadowOpacity: 0.35,
    shadowRadius: 2,
  },
  pesoBodyLight100: {
    position: "absolute",
    top: 14,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#A855F7",
    opacity: 0.65,
  },
  pesoGuillocheWave100: {
    position: "absolute",
    top: 8,
    left: -10,
    width: 70,
    height: 45,
    borderRadius: 24,
    borderWidth: 4,
    borderColor: "rgba(243, 232, 255, 0.16)",
  },
  pesoBill500: {
    position: "absolute",
    top: 22,
    right: 23,
    width: 84,
    height: 64,
    borderRadius: 4,
    backgroundColor: "#D97706",
    borderWidth: 1,
    borderColor: "#FFFBEB",
    transform: [{ rotate: "1deg" }],
    overflow: "hidden",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: -1, height: 1 },
    shadowOpacity: 0.4,
    shadowRadius: 2,
  },
  pesoBodyLight500: {
    position: "absolute",
    top: 14,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#FDE047",
    opacity: 0.72,
  },
  pesoGuillocheWave500: {
    position: "absolute",
    top: 8,
    left: -10,
    width: 72,
    height: 46,
    borderRadius: 24,
    borderWidth: 4,
    borderColor: "rgba(254, 252, 232, 0.28)",
  },
  pesoBill1000: {
    position: "absolute",
    top: 24,
    right: 38,
    width: 88,
    height: 66,
    borderRadius: 4,
    backgroundColor: "#0369A1",
    borderWidth: 1,
    borderColor: "#F0F9FF",
    transform: [{ rotate: "-8deg" }],
    overflow: "hidden",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: -1, height: 1 },
    shadowOpacity: 0.45,
    shadowRadius: 2.5,
  },
  pesoBodyLight1000: {
    position: "absolute",
    top: 14,
    left: 14,
    right: 0,
    bottom: 0,
    backgroundColor: "#38BDF8",
    opacity: 0.58,
  },
  pesoGuillocheWave1000: {
    position: "absolute",
    top: 10,
    left: 10,
    width: 68,
    height: 46,
    borderRadius: 24,
    borderWidth: 4,
    borderColor: "rgba(224, 242, 254, 0.2)",
  },
  pesoLeftPaperEdge: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: 14,
    backgroundColor: "#F8FAFC",
    borderRightWidth: 0.8,
    borderRightColor: "rgba(15, 23, 42, 0.14)",
    justifyContent: "center",
    alignItems: "center",
  },
  pesoVerticalSerial: {
    fontSize: 4.5,
    fontWeight: "800",
    color: "#1E293B",
    letterSpacing: 0.3,
    transform: [{ rotate: "-90deg" }],
    width: 34,
    textAlign: "center",
  },
  pesoHeaderRepublic: {
    position: "absolute",
    top: 3.5,
    left: 17,
    fontSize: 3.6,
    fontWeight: "800",
    color: "rgba(240, 249, 255, 0.88)",
    letterSpacing: 0.2,
  },
  pesoInnerFrame: {
    position: "absolute",
    top: 2.5,
    bottom: 2.5,
    left: 2.5,
    right: 2.5,
    borderRadius: 2.5,
    borderWidth: 0.7,
    borderColor: "rgba(255, 255, 255, 0.45)",
  },
  pesoInnerFrameWithMargin: {
    position: "absolute",
    top: 2.5,
    bottom: 2.5,
    left: 16.5,
    right: 2.5,
    borderRadius: 2.5,
    borderWidth: 0.7,
    borderColor: "rgba(255, 255, 255, 0.48)",
  },
  pesoSealCircle: {
    position: "absolute",
    top: 15,
    left: 21,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    borderWidth: 0.9,
    borderColor: "rgba(255, 255, 255, 0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  pesoBaybayinGlyph: {
    fontSize: 9,
    fontWeight: "800",
    color: "rgba(255, 255, 255, 0.78)",
  },
  pesoPolymerClearWindow: {
    position: "absolute",
    top: 17,
    right: 17,
    width: 11,
    height: 16,
    borderRadius: 5.5,
    backgroundColor: "#141518",
    borderWidth: 1,
    borderColor: "rgba(186, 230, 253, 0.85)",
    justifyContent: "center",
    alignItems: "center",
  },
  pesoPolymerRosette: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "rgba(253, 224, 71, 0.75)",
  },
  pesoSecurityStrip: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 11,
    width: 3.5,
    backgroundColor: "rgba(254, 240, 138, 0.35)",
    borderLeftWidth: 0.4,
    borderRightWidth: 0.4,
    borderColor: "rgba(255, 255, 255, 0.7)",
    justifyContent: "space-evenly",
    alignItems: "center",
    paddingVertical: 3,
  },
  pesoThreadDash: {
    width: 2.8,
    height: 2.2,
    backgroundColor: "#B45309",
    opacity: 0.75,
  },
  pesoCornerDenom1000: {
    position: "absolute",
    top: 3,
    right: 4,
    color: "#FFFFFF",
    fontSize: 10.5,
    fontWeight: "900",
    letterSpacing: -0.4,
    textShadowColor: "rgba(3, 105, 161, 0.9)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1.5,
  },
  pesoCornerDenom500: {
    position: "absolute",
    top: 3,
    right: 4.5,
    color: "#451A03",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  pesoCornerDenom100: {
    position: "absolute",
    top: 3,
    right: 4.5,
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: -0.4,
    textShadowColor: "rgba(76, 29, 149, 0.85)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1.5,
  },
  walletFrontPocket: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "54%",
    backgroundColor: "#1F2127",
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    borderTopWidth: 1.5,
    borderTopColor: "#3F4451",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.45,
    shadowRadius: 4,
  },
  walletPocketTopRim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 1.5,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
  },
  walletPocketStitch: {
    position: "absolute",
    top: 5,
    left: 6,
    right: 6,
    bottom: 4,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderBottomLeftRadius: 11,
    borderBottomRightRadius: 11,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "rgba(203, 213, 225, 0.36)",
  },
  walletThumbNotch: {
    position: "absolute",
    top: -1,
    alignSelf: "center",
    width: 42,
    height: 9,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    backgroundColor: "#141518",
    borderBottomWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: "#3F4451",
  },
});