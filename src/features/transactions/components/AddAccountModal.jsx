import React, { useState, useContext } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { insertAccount } from "../../../api/accountsRepo";
import { ThemeContext } from "../../../context/ThemeContext";
import WalletCardLogo from "../../../components/WalletCardLogo";
import CashWalletArtwork from "../../../components/CashWalletArtwork";
import { BRAND_LOGO_OPTIONS } from "../../../utils/walletBrands";

const PALETTE_COLORS = [
  null,
  "#141518", // Obsidian Leather Black (Cash)
  "#007DFE", // GCash Blue
  "#580B10", // BPI Crimson
  "#F97316", // MariBank Coral
  "#0B0F12", // Maya Matte Black
  "#004E9E", // BDO Blue
  "#111827", // GoTyme Charcoal
  "#141214", // CIMB Bank Charcoal
  "#2563EB", // Royal Blue
  "#059669", // Emerald Green
  "#7C3AED", // Violet Purple
  "#0F294A", // Savings Vault Navy
];

const BRAND_CARDS = [
  {
    id: "brand:cash",
    label: "Cash",
    badge: "₱",
    defaultName: "Cash",
    defaultColor: "#141518",
    chipType: "silver",
    accent: "#E2E8F0",
  },
  {
    id: "brand:gcash",
    label: "GCash",
    badge: "G",
    defaultName: "GCash",
    defaultColor: "#007DFE",
    chipType: "gold",
    accent: "#93C5FD",
  },
  {
    id: "brand:bpi",
    label: "BPI",
    badge: "BPI",
    defaultName: "BPI",
    defaultColor: "#580B10",
    chipType: "gold",
    accent: "#FBBF24",
  },
  {
    id: "brand:maribank",
    label: "MariBank",
    badge: "M",
    defaultName: "MariBank",
    defaultColor: "#F97316",
    chipType: "gold",
    accent: "#FED7AA",
  },
  {
    id: "brand:maya",
    label: "Maya",
    badge: "m",
    defaultName: "Maya",
    defaultColor: "#0B0F12",
    chipType: "silver",
    accent: "#00E07D",
  },
  {
    id: "brand:bdo",
    label: "BDO",
    badge: "BDO",
    defaultName: "BDO",
    defaultColor: "#004E9E",
    chipType: "silver",
    accent: "#FACC15",
  },
  {
    id: "brand:gotyme",
    label: "GoTyme",
    badge: "GT",
    defaultName: "GoTyme",
    defaultColor: "#111827",
    chipType: "silver",
    accent: "#06E5D6",
  },
  {
    id: "brand:cimb",
    label: "CIMB Bank",
    badge: "CIMB",
    defaultName: "CIMB Bank",
    defaultColor: "#141214",
    chipType: "gold",
    accent: "#E11D48",
  },
  {
    id: "brand:savings",
    label: "Savings",
    badge: "SAV",
    defaultName: "Savings",
    defaultColor: "#0F294A",
    chipType: "silver",
    accent: "#38BDF8",
  },
];

const ACCOUNT_ICONS = [
  { id: "wallet-outline", label: "Wallet" },
  { id: "card-outline", label: "Card" },
  { id: "cash-outline", label: "Cash" },
  { id: "phone-portrait-outline", label: "E-Wallet" },
  { id: "business-outline", label: "Bank" },
  { id: "shield-checkmark-outline", label: "Savings" },
  { id: "trending-up-outline", label: "Invest" },
];

export default function AddAccountModal({ visible, onClose, onSuccess }) {
  const { theme } = useContext(ThemeContext);

  const [name, setName] = useState("");
  const [balance, setBalance] = useState("");
  const [color, setColor] = useState("#007DFE");
  const [cardStyle, setCardStyle] = useState("brand:gcash");
  const [icon, setIcon] = useState("brand:gcash");

  const handleSave = () => {
    if (!name.trim()) return;
    insertAccount(name.trim(), parseFloat(balance) || 0, color, icon);
    setName("");
    setBalance("");
    setColor("#007DFE");
    setCardStyle("brand:gcash");
    setIcon("brand:gcash");
    onSuccess();
    onClose();
  };

  const handleSelectCardStyle = (brand) => {
    setCardStyle(brand.id);
    setColor(brand.defaultColor);
    const matchingLogo = BRAND_LOGO_OPTIONS.find(
      (item) => item.brandId === brand.id,
    );
    setIcon(matchingLogo ? matchingLogo.id : brand.id);
    if (!name.trim()) {
      setName(brand.defaultName);
    }
  };

  const handleSelectLogoOrIcon = (iconValue) => {
    setIcon(iconValue);
    if (iconValue === "cash-outline" || iconValue === "brand:cash") {
      setCardStyle("brand:cash");
      setColor("#141518");
    }
  };

  const activeStyle = BRAND_CARDS.find((b) => b.id === cardStyle) || null;
  const isCash =
    activeStyle?.id === "brand:cash" ||
    icon === "brand:cash" ||
    icon === "cash-outline" ||
    (!activeStyle && name.trim().toLowerCase() === "cash");
  const isSavings =
    !isCash &&
    (activeStyle?.id === "brand:savings" ||
      (!activeStyle &&
        (icon === "brand:savings" || name.trim().toLowerCase() === "savings")));

  const previewBg = isCash
    ? "#141518"
    : color || activeStyle?.defaultColor || "#1E293B";
  const chipType = activeStyle?.chipType || (color ? "gold" : "silver");
  const accentColor = isCash
    ? "#E2E8F0"
    : activeStyle?.accent || "rgba(255, 255, 255, 0.25)";

  const brandTitleColor =
    activeStyle?.id === "brand:maya"
      ? "#00E07D"
      : activeStyle?.id === "brand:gotyme"
        ? "#06E5D6"
        : "#FFFFFF";

  const parsedBalance = parseFloat(balance);
  const formattedBalance = Number.isFinite(parsedBalance)
    ? parsedBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })
    : "0.00";

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.keyboardView}
        >
          <View
            style={[
              styles.modalContainer,
              { backgroundColor: theme.cardBg, borderColor: theme.border },
            ]}
          >
            {/* Header */}
            <View style={styles.headerRow}>
              <View style={styles.titleContainer}>
                <View
                  style={[
                    styles.titleIndicator,
                    { backgroundColor: theme.primary },
                  ]}
                />
                <Text style={[styles.modalTitle, { color: theme.text }]}>
                  Add New Wallet
                </Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                style={[styles.closeBtn, { backgroundColor: theme.inputBg }]}
                activeOpacity={0.8}
              >
                <Ionicons name="close" size={18} color={theme.text} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="none"
            >
              {/* Live Card Preview */}
              <View style={styles.previewContainer}>
                <View
                  style={[
                    styles.physicalPreviewCard,
                    {
                      backgroundColor: previewBg,
                      borderColor:
                        activeStyle?.id === "brand:maya"
                          ? "#00E07D"
                          : activeStyle?.id === "brand:gotyme"
                            ? "#06E5D6"
                            : isSavings
                              ? "#38BDF8"
                              : isCash
                                ? "rgba(148, 163, 184, 0.32)"
                                : "rgba(255, 255, 255, 0.22)",
                    },
                  ]}
                >
                  {isCash && <CashWalletArtwork />}

                  {!isCash && activeStyle?.id === "brand:gcash" && (
                    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                      <View style={styles.gcashTriangle} />
                      <View style={styles.gcashRing} />
                      <View style={styles.cardDiagonalSheen} />
                    </View>
                  )}
                  {!isCash && activeStyle?.id === "brand:bpi" && (
                    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                      <View style={styles.bpiRayOne} />
                      <View style={styles.bpiRayTwo} />
                      <View style={styles.cardGlowBottomLeft} />
                    </View>
                  )}
                  {!isCash && activeStyle?.id === "brand:maribank" && (
                    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                      <View style={styles.mariTopArc} />
                      <Text style={styles.mariWatermark}>MariBank</Text>
                    </View>
                  )}
                  {!isCash && activeStyle?.id === "brand:maya" && (
                    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                      <View style={styles.mayaGlow} />
                      <Text style={styles.mayaWatermark}>m</Text>
                    </View>
                  )}
                  {!isCash && activeStyle?.id === "brand:bdo" && (
                    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                      <View style={styles.bdoBlockLeft} />
                      <View style={styles.bdoBlockRight} />
                      <View style={styles.cardDiagonalSheen} />
                    </View>
                  )}
                  {!isCash && activeStyle?.id === "brand:gotyme" && (
                    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                      <View style={styles.gotymeTealZone} />
                      <View
                        style={[
                          styles.gotymeStripe,
                          { top: 48, height: 2, opacity: 0.35 },
                        ]}
                      />
                      <View
                        style={[
                          styles.gotymeStripe,
                          { top: 58, height: 3, opacity: 0.5 },
                        ]}
                      />
                      <View
                        style={[
                          styles.gotymeStripe,
                          { top: 70, height: 4, opacity: 0.7 },
                        ]}
                      />
                      <View
                        style={[
                          styles.gotymeStripe,
                          { top: 84, height: 6, opacity: 0.9 },
                        ]}
                      />
                    </View>
                  )}
                  {!isCash && activeStyle?.id === "brand:cimb" && (
                    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                      <View style={styles.cimbLeftCrimsonEdge} />
                      <View style={styles.cimbChevronDark} />
                      <View style={styles.cimbChevronGoldLine} />
                      <View style={styles.cardDiagonalSheen} />
                    </View>
                  )}
                  {isSavings && (
                    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                      <View style={styles.savingsVaultCircleOuter} />
                      <View style={styles.savingsVaultCircleInner} />
                      <View style={styles.cardDiagonalSheen} />
                    </View>
                  )}
                  {!isCash && !activeStyle && !isSavings && (
                    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                      <View
                        style={[
                          styles.cardGlowTopRight,
                          { backgroundColor: accentColor },
                        ]}
                      />
                      <View style={styles.cardGlowBottomLeft} />
                      <View style={styles.cardDiagonalSheen} />
                    </View>
                  )}

                  {/* Top Row */}
                  <View style={styles.cardTopRow}>
                    <View style={styles.cardBrandRow}>
                      <WalletCardLogo
                        icon={icon}
                        size={26}
                        borderColor={accentColor}
                      />
                      <Text
                        style={[
                          styles.mockCardName,
                          { color: brandTitleColor },
                        ]}
                        numberOfLines={1}
                      >
                        {name.trim() || activeStyle?.label || "Wallet Name"}
                      </Text>
                    </View>

                    <View style={styles.previewBadge}>
                      <Text style={styles.previewBadgeText}>
                        {isCash
                          ? "CASH · PREVIEW"
                          : isSavings
                            ? "VAULT · PREVIEW"
                            : activeStyle?.id === "brand:bpi" ||
                                activeStyle?.id === "brand:bdo" ||
                                activeStyle?.id === "brand:gotyme" ||
                                activeStyle?.id === "brand:cimb"
                              ? "DEBIT · PREVIEW"
                              : "LIVE PREVIEW"}
                      </Text>
                    </View>
                  </View>

                  {/* Middle Row */}
                  {isCash ? (
                    <View style={styles.cashCleanMiddleRow} />
                  ) : isSavings ? (
                    <View style={styles.savingsMiddleRow}>
                      <View style={styles.savingsPill}>
                        <Ionicons
                          name="shield-checkmark-outline"
                          size={11}
                          color="#FDE68A"
                        />
                        <Text style={styles.savingsPillText}>
                          RESERVE VAULT
                        </Text>
                      </View>
                    </View>
                  ) : (
                    <View style={styles.chipRow}>
                      <View
                        style={[
                          styles.emvChip,
                          chipType === "gold"
                            ? styles.emvChipGold
                            : styles.emvChipSilver,
                        ]}
                      >
                        <View style={styles.emvLineHorizontal} />
                        <View style={styles.emvLineVertical} />
                      </View>

                      <Ionicons
                        name="wifi"
                        size={16}
                        color="rgba(255, 255, 255, 0.78)"
                        style={styles.contactlessIcon}
                      />
                    </View>
                  )}

                  {/* Bottom Row */}
                  <View style={styles.cardBottomRow}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={styles.cardBalanceCaption}>
                        {isCash
                          ? "CASH ON HAND"
                          : isSavings
                            ? "VAULT BALANCE"
                            : "AVAILABLE BALANCE"}
                      </Text>
                      <Text style={styles.mockCardBalance} numberOfLines={1}>
                        ₱{formattedBalance}
                      </Text>
                    </View>

                    {isCash ? (
                      <View style={styles.cashMinimalRight}>
                        <View style={styles.cashBillCoinRow}>
                          <View style={styles.cashMiniBill}>
                            <Text style={styles.cashMiniBillSymbol}>₱</Text>
                          </View>
                          <View style={styles.cashMiniCoin}>
                            <Text style={styles.cashMiniCoinSymbol}>₱</Text>
                          </View>
                        </View>
                        <Text style={styles.cashMinimalLabel} numberOfLines={1}>
                          BILLS & COINS
                        </Text>
                      </View>
                    ) : isSavings ? (
                      <View style={styles.savingsBottomRight}>
                        <View style={styles.savingsVaultMark}>
                          <View style={styles.savingsVaultDot} />
                        </View>
                        <Text
                          style={styles.savingsRightCaption}
                          numberOfLines={1}
                        >
                          VAULT FUND
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.cardDigitsBox}>
                        <Text style={styles.cardDigitsText}>•••• 8842</Text>
                        <View style={styles.cardCircles}>
                          <View
                            style={[
                              styles.cardCircle,
                              { backgroundColor: "#EF4444" },
                            ]}
                          />
                          <View
                            style={[
                              styles.cardCircle,
                              { backgroundColor: "#F59E0B", marginLeft: -6 },
                            ]}
                          />
                        </View>
                      </View>
                    )}
                  </View>
                </View>
              </View>

              {/* Card Style Presets */}
              <Text style={[styles.label, { color: theme.subText }]}>
                Card Style
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.iconRow}
                keyboardShouldPersistTaps="handled"
              >
                {BRAND_CARDS.map((brand) => {
                  const isSelected = cardStyle === brand.id;
                  return (
                    <TouchableOpacity
                      key={brand.id}
                      style={[
                        styles.brandChip,
                        {
                          backgroundColor: theme.inputBg,
                          borderColor: theme.border,
                        },
                        isSelected && {
                          backgroundColor: theme.primary,
                          borderColor: theme.primary,
                        },
                      ]}
                      onPress={() => handleSelectCardStyle(brand)}
                      activeOpacity={0.8}
                    >
                      <View
                        style={[
                          styles.miniSwatch,
                          {
                            backgroundColor: brand.defaultColor,
                            borderColor: brand.accent,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.miniSwatchText,
                            {
                              color:
                                brand.id === "brand:maya"
                                  ? "#00E07D"
                                  : brand.id === "brand:gotyme"
                                    ? "#06E5D6"
                                    : "#FFFFFF",
                            },
                          ]}
                        >
                          {brand.badge}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.iconChipText,
                          { color: isSelected ? "#FFFFFF" : theme.subText },
                        ]}
                      >
                        {brand.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Brand Logo from assets/brands */}
              {BRAND_LOGO_OPTIONS.length > 0 && (
                <>
                  <Text style={[styles.label, { color: theme.subText }]}>
                    Bank / Brand Logo
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.iconRow}
                    keyboardShouldPersistTaps="handled"
                  >
                    {BRAND_LOGO_OPTIONS.map((logo) => {
                      const isSelected = icon === logo.id;
                      return (
                        <TouchableOpacity
                          key={logo.id}
                          style={[
                            styles.brandChip,
                            {
                              backgroundColor: theme.inputBg,
                              borderColor: theme.border,
                            },
                            isSelected && {
                              backgroundColor: theme.primary,
                              borderColor: theme.primary,
                            },
                          ]}
                          onPress={() => handleSelectLogoOrIcon(logo.id)}
                          activeOpacity={0.8}
                        >
                          <Image
                            source={logo.source}
                            style={styles.logoPickerThumb}
                            resizeMode="contain"
                          />
                          <Text
                            style={[
                              styles.iconChipText,
                              { color: isSelected ? "#FFFFFF" : theme.subText },
                            ]}
                          >
                            {logo.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </>
              )}

              {/* Wallet Name Input */}
              <Text style={[styles.label, { color: theme.subText }]}>
                Wallet Name
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.inputBg,
                    color: theme.text,
                    borderColor: theme.border,
                  },
                ]}
                placeholder="Enter wallet name..."
                placeholderTextColor={theme.subText}
                value={name}
                onChangeText={setName}
              />

              {/* Initial Balance Input */}
              <Text style={[styles.label, { color: theme.subText }]}>
                Initial Balance (₱)
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.inputBg,
                    color: theme.text,
                    borderColor: theme.border,
                  },
                ]}
                placeholder="0.00"
                placeholderTextColor={theme.subText}
                keyboardType="numeric"
                value={balance}
                onChangeText={setBalance}
              />

              {/* Generic Account Icon */}
              <Text style={[styles.label, { color: theme.subText }]}>
                Or Generic Icon
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.iconRow}
                keyboardShouldPersistTaps="handled"
              >
                {ACCOUNT_ICONS.map((item) => {
                  const isSelected = icon === item.id;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[
                        styles.iconChip,
                        {
                          backgroundColor: theme.inputBg,
                          borderColor: theme.border,
                        },
                        isSelected && {
                          backgroundColor: theme.primary,
                          borderColor: theme.primary,
                        },
                      ]}
                      onPress={() => handleSelectLogoOrIcon(item.id)}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name={item.id}
                        size={15}
                        color={isSelected ? "#FFFFFF" : theme.subText}
                      />
                      <Text
                        style={[
                          styles.iconChipText,
                          { color: isSelected ? "#FFFFFF" : theme.subText },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Choose Card Fill Color */}
              <Text style={[styles.label, { color: theme.subText }]}>
                Card Color Theme
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.colorRow}
                keyboardShouldPersistTaps="handled"
              >
                {PALETTE_COLORS.map((c, index) => {
                  const isSelected = color === c;
                  const circleBg = c || "#1E293B";

                  return (
                    <TouchableOpacity
                      key={c || `default-${index}`}
                      style={[
                        styles.colorCircle,
                        {
                          backgroundColor: circleBg,
                          borderColor: theme.border,
                        },
                        isSelected && styles.selectedColor,
                      ]}
                      onPress={() => setColor(c)}
                      activeOpacity={0.8}
                    >
                      {isSelected && (
                        <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                      )}
                      {!c && !isSelected && (
                        <Ionicons
                          name="contrast-outline"
                          size={13}
                          color="#CBD5E1"
                        />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Action Button */}
              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: theme.primary }]}
                onPress={handleSave}
                activeOpacity={0.85}
              >
                <Ionicons
                  name="checkmark-circle-outline"
                  size={16}
                  color="#FFFFFF"
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.saveBtnText}>Create Wallet</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "flex-end",
  },
  keyboardView: {
    width: "100%",
    justifyContent: "flex-end",
  },
  modalContainer: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 18,
    paddingTop: 18,
    borderWidth: 1,
    borderBottomWidth: 0,
    width: "100%",
    maxHeight: "92%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  titleIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "700",
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  previewContainer: {
    alignItems: "center",
    marginVertical: 8,
  },
  physicalPreviewCard: {
    width: "100%",
    height: 144,
    borderRadius: 18,
    padding: 16,
    justifyContent: "space-between",
    borderWidth: 1,
    overflow: "hidden",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.24,
    shadowRadius: 6,
  },
  cardGlowTopRight: {
    position: "absolute",
    top: -42,
    right: -30,
    width: 130,
    height: 130,
    borderRadius: 65,
    opacity: 0.35,
  },
  cardGlowBottomLeft: {
    position: "absolute",
    bottom: -50,
    left: -34,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(0, 0, 0, 0.2)",
  },
  cardDiagonalSheen: {
    position: "absolute",
    top: -24,
    left: 72,
    width: 58,
    height: 210,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    transform: [{ rotate: "24deg" }],
  },
  cashCleanMiddleRow: {
    minHeight: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  cashMinimalRight: {
    alignItems: "flex-end",
  },
  cashBillCoinRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 3,
  },
  cashMiniBill: {
    width: 24,
    height: 14,
    borderRadius: 3,
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.35)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 5,
  },
  cashMiniBillSymbol: {
    color: "#FFFFFF",
    fontSize: 8.5,
    fontWeight: "800",
  },
  cashMiniCoin: {
    width: 15,
    height: 15,
    borderRadius: 7.5,
    backgroundColor: "#FBBF24",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.55)",
    justifyContent: "center",
    alignItems: "center",
  },
  cashMiniCoinSymbol: {
    color: "#1E293B",
    fontSize: 8.5,
    fontWeight: "900",
  },
  cashMinimalLabel: {
    color: "rgba(255, 255, 255, 0.78)",
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  gcashTriangle: {
    position: "absolute",
    right: -20,
    top: 12,
    width: 110,
    height: 110,
    backgroundColor: "rgba(255, 255, 255, 0.11)",
    transform: [{ rotate: "35deg" }],
  },
  gcashRing: {
    position: "absolute",
    bottom: -40,
    left: -26,
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 11,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  bpiRayOne: {
    position: "absolute",
    top: -20,
    right: -12,
    width: 170,
    height: 40,
    backgroundColor: "rgba(255, 255, 255, 0.07)",
    transform: [{ rotate: "-18deg" }],
  },
  bpiRayTwo: {
    position: "absolute",
    bottom: 10,
    left: -20,
    width: 180,
    height: 30,
    backgroundColor: "rgba(251, 191, 36, 0.08)",
    transform: [{ rotate: "14deg" }],
  },
  mariTopArc: {
    position: "absolute",
    top: -42,
    right: -26,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
  },
  mariWatermark: {
    position: "absolute",
    right: 14,
    top: 42,
    fontSize: 26,
    fontWeight: "900",
    color: "rgba(255, 255, 255, 0.15)",
    letterSpacing: -0.5,
  },
  mayaGlow: {
    position: "absolute",
    top: -42,
    right: -30,
    width: 125,
    height: 125,
    borderRadius: 62,
    backgroundColor: "rgba(0, 224, 125, 0.13)",
  },
  mayaWatermark: {
    position: "absolute",
    left: 14,
    bottom: -16,
    fontSize: 72,
    fontWeight: "900",
    color: "rgba(255, 255, 255, 0.06)",
  },
  bdoBlockLeft: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 104,
    height: 144,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
  },
  bdoBlockRight: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 120,
    height: 68,
    backgroundColor: "rgba(0, 0, 0, 0.14)",
  },
  gotymeTealZone: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 46,
    backgroundColor: "rgba(6, 229, 214, 0.22)",
  },
  gotymeStripe: {
    position: "absolute",
    left: 0,
    right: 0,
    backgroundColor: "#06E5D6",
  },
  cimbLeftCrimsonEdge: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: 6,
    backgroundColor: "#991B1B",
  },
  cimbChevronDark: {
    position: "absolute",
    right: 26,
    top: 26,
    width: 68,
    height: 68,
    borderRightWidth: 14,
    borderTopWidth: 14,
    borderColor: "rgba(255, 255, 255, 0.09)",
    transform: [{ rotate: "45deg" }],
  },
  cimbChevronGoldLine: {
    position: "absolute",
    right: 42,
    top: 34,
    width: 52,
    height: 52,
    borderRightWidth: 1.5,
    borderTopWidth: 1.5,
    borderColor: "rgba(251, 191, 36, 0.35)",
    transform: [{ rotate: "45deg" }],
  },
  savingsVaultCircleOuter: {
    position: "absolute",
    right: -22,
    bottom: -22,
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 1.5,
    borderColor: "rgba(56, 189, 248, 0.2)",
  },
  savingsVaultCircleInner: {
    position: "absolute",
    right: -10,
    bottom: -10,
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "rgba(255, 255, 255, 0.16)",
  },
  savingsMiddleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  savingsPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(0, 0, 0, 0.24)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(253, 230, 138, 0.25)",
  },
  savingsPillText: {
    color: "#FDE68A",
    fontSize: 8.5,
    fontWeight: "800",
    letterSpacing: 0.7,
  },
  savingsBottomRight: {
    alignItems: "flex-end",
  },
  savingsVaultMark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "rgba(253, 230, 138, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 3,
  },
  savingsVaultDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: "#FBBF24",
  },
  savingsRightCaption: {
    color: "rgba(253, 230, 138, 0.85)",
    fontSize: 8.5,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  cardTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardBrandRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 8,
    gap: 8,
  },
  logoPickerThumb: {
    width: 20,
    height: 20,
    borderRadius: 6,
    backgroundColor: "#FFFFFF",
  },
  mockCardName: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  previewBadge: {
    backgroundColor: "rgba(0, 0, 0, 0.22)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  previewBadgeText: {
    color: "rgba(255, 255, 255, 0.88)",
    fontSize: 8.5,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  chipRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  emvChip: {
    width: 34,
    height: 24,
    borderRadius: 5,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  emvChipGold: {
    backgroundColor: "#FBBF24",
    borderColor: "#FEF3C7",
  },
  emvChipSilver: {
    backgroundColor: "#CBD5E1",
    borderColor: "#F1F5F9",
  },
  emvLineHorizontal: {
    position: "absolute",
    width: "100%",
    height: 1,
    backgroundColor: "rgba(15, 23, 42, 0.28)",
  },
  emvLineVertical: {
    position: "absolute",
    width: 1,
    height: "100%",
    backgroundColor: "rgba(15, 23, 42, 0.28)",
  },
  contactlessIcon: {
    transform: [{ rotate: "90deg" }],
  },
  cardBottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  cardBalanceCaption: {
    color: "rgba(255, 255, 255, 0.78)",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.7,
    marginBottom: 2,
  },
  mockCardBalance: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  cardDigitsBox: {
    alignItems: "flex-end",
  },
  cardDigitsText: {
    color: "rgba(255, 255, 255, 0.82)",
    fontSize: 10.5,
    fontWeight: "600",
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  cardCircles: {
    flexDirection: "row",
    alignItems: "center",
  },
  cardCircle: {
    width: 15,
    height: 15,
    borderRadius: 7.5,
    opacity: 0.88,
  },
  label: {
    fontSize: 10,
    fontWeight: "700",
    marginBottom: 6,
    marginTop: 12,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  input: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 10,
    fontSize: 13,
    borderWidth: 1,
  },
  iconRow: {
    flexDirection: "row",
    paddingVertical: 4,
  },
  brandChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    marginRight: 6,
    gap: 6,
  },
  miniSwatch: {
    width: 20,
    height: 20,
    borderRadius: 6,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
  },
  miniSwatchText: {
    fontSize: 8.5,
    fontWeight: "900",
  },
  iconChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    marginRight: 6,
    gap: 5,
  },
  iconChipText: {
    fontSize: 11,
    fontWeight: "600",
  },
  colorRow: {
    flexDirection: "row",
    marginTop: 6,
    paddingVertical: 4,
  },
  colorCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    marginRight: 8,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
  },
  selectedColor: {
    borderWidth: 2,
    borderColor: "#FFFFFF",
    transform: [{ scale: 1.08 }],
  },
  saveBtn: {
    flexDirection: "row",
    height: 46,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 24,
    marginBottom: 10,
    elevation: 3,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  saveBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
});