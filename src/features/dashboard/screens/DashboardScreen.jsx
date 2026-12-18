import React, { useState, useEffect, useRef, useContext } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Animated,
  Easing,
  AppState,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  getTotalBalance,
  getAllAccounts,
  deleteAccount,
  updateAccountsOrder,
} from "../../../api/accountsRepo";
import {
  getAllTransactions,
  deleteTransaction,
} from "../../../api/transactionsRepo";
import AddTransactionModal from "../../transactions/components/AddTransactionModal";
import EditTransactionModal from "../../transactions/components/EditTransactionModal";
import AddAccountModal from "../../transactions/components/AddAccountModal";
import EditAccountModal from "../../transactions/components/EditAccountModal";
import TransferModal from "../components/TransferModal";
import SwipeableCard from "../../transactions/components/SwipeableCard";
import WalletCardLogo, {
  BRAND_LOGOS,
} from "../../../components/WalletCardLogo";
import { ThemeContext } from "../../../context/ThemeContext";
import { formatTransactionDate } from "../../../utils/dateFormatter";

const BRAND_STYLES = {
  "brand:cash": {
    id: "brand:cash",
    label: "Cash",
    badge: "₱",
    defaultBg: "#141518",
    chipType: "silver",
    accent: "#E2E8F0",
    borderActive: "#FBBF24",
  },
  "brand:gcash": {
    id: "brand:gcash",
    label: "GCash",
    badge: "G",
    defaultBg: "#007DFE",
    chipType: "gold",
    accent: "#93C5FD",
    borderActive: "#FFFFFF",
  },
  "brand:bpi": {
    id: "brand:bpi",
    label: "BPI",
    badge: "BPI",
    defaultBg: "#580B10",
    chipType: "gold",
    accent: "#FBBF24",
    borderActive: "#FBBF24",
  },
  "brand:maribank": {
    id: "brand:maribank",
    label: "MariBank",
    badge: "M",
    defaultBg: "#F97316",
    chipType: "gold",
    accent: "#FED7AA",
    borderActive: "#FFFFFF",
  },
  "brand:maya": {
    id: "brand:maya",
    label: "maya",
    badge: "m",
    defaultBg: "#0B0F12",
    chipType: "silver",
    accent: "#00E07D",
    borderActive: "#00E07D",
  },
  "brand:bdo": {
    id: "brand:bdo",
    label: "BDO",
    badge: "BDO",
    defaultBg: "#004E9E",
    chipType: "silver",
    accent: "#FACC15",
    borderActive: "#FACC15",
  },
  "brand:gotyme": {
    id: "brand:gotyme",
    label: "GoTyme",
    badge: "GT",
    defaultBg: "#111827",
    chipType: "silver",
    accent: "#06E5D6",
    borderActive: "#06E5D6",
  },
  "brand:cimb": {
    id: "brand:cimb",
    label: "CIMB Bank",
    badge: "CIMB",
    defaultBg: "#141214",
    chipType: "gold",
    accent: "#E11D48",
    borderActive: "#FBBF24",
  },
  "brand:savings": {
    id: "brand:savings",
    label: "Savings",
    badge: "SAV",
    defaultBg: "#0F294A",
    chipType: "gold",
    accent: "#38BDF8",
    borderActive: "#38BDF8",
  },
};

function formatCardCurrency(amount) {
  const num = Number(amount) || 0;
  const formatted = Math.abs(num).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return num < 0 ? `-₱${formatted}` : `₱${formatted}`;
}

function resolveBrandStyle(account) {
  if (account?.icon && BRAND_STYLES[account.icon]) {
    return BRAND_STYLES[account.icon];
  }
  if (
    typeof account?.name === "string" &&
    account.name.trim().toLowerCase() === "cash"
  ) {
    return BRAND_STYLES["brand:cash"];
  }
  if (account?.color) {
    const colorMatch = Object.values(BRAND_STYLES).find(
      (b) => b.defaultBg.toLowerCase() === String(account.color).toLowerCase(),
    );
    if (colorMatch) return colorMatch;
  }
  if (
    typeof account?.name === "string" &&
    account.name.trim().toLowerCase() === "savings"
  ) {
    return BRAND_STYLES["brand:savings"];
  }
  return null;
}

function getCardVisualMeta(account, index) {
  const brand = resolveBrandStyle(account);
  const bgColor = account?.color || brand?.defaultBg || "#1E293B";
  const chipType = brand?.chipType || (account?.color ? "gold" : "silver");
  const accentColor = brand?.accent || "rgba(255, 255, 255, 0.25)";
  const num = Number(account?.id) || index + 1;
  const lastFour = String(((num * 137 + 4200) % 9000) + 1000);

  return {
    brand,
    bgColor,
    chipType,
    accentColor,
    lastFour,
  };
}

const AnimatedTouchableOpacity =
  Animated.createAnimatedComponent(TouchableOpacity);

function ShimmeringAccountCard({
  children,
  style,
  cardWidth = 214,
  delay = 0,
  tint = "rgba(255, 255, 255, 0.16)",
  isSelected = false,
  isDimmed = false,
  isCash = false,
  brand,
  accentColor,
  onPress,
  onLongPress,
  activeOpacity = 0.88,
}) {
  const animValue = useRef(new Animated.Value(0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let loop;
    let startTimer;

    const startAnimation = () => {
      startTimer = setTimeout(() => {
        loop = Animated.loop(
          Animated.sequence([
            Animated.timing(animValue, {
              toValue: 0,
              duration: 0,
              useNativeDriver: true,
            }),
            Animated.timing(animValue, {
              toValue: 1,
              duration: isCash ? 1600 : 1400,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.delay(isCash ? 2600 : 2400),
          ]),
        );
        loop.start();
      }, delay);
    };

    const stopAnimation = () => {
      clearTimeout(startTimer);
      if (loop) loop.stop();
    };

    startAnimation();

    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        stopAnimation();
        startAnimation();
      } else {
        stopAnimation();
      }
    });

    return () => {
      stopAnimation();
      sub.remove();
    };
  }, [animValue, delay, isCash]);

  const handlePressIn = () => {
    Animated.spring(pressScale, {
      toValue: 0.965,
      useNativeDriver: true,
      speed: 45,
      bounciness: 4,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressScale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 32,
      bounciness: 6,
    }).start();
  };

  // Bill peek progress (0 -> 1 -> 0 smooth bell curve)
  const peekAnim = animValue.interpolate({
    inputRange: [0, 0.45, 0.65, 1],
    outputRange: [0, 1, 1, 0],
  });

  // 3D transform: Leather pocket lift for Cash vs. 3D slant for plastic cards
  const cardTransform = isCash
    ? [
        { perspective: 900 },
        {
          translateY: animValue.interpolate({
            inputRange: [0, 0.45, 0.65, 1],
            outputRange: [0, -2.5, -2.5, 0],
          }),
        },
        {
          rotateX: animValue.interpolate({
            inputRange: [0, 0.45, 0.65, 1],
            outputRange: ["0deg", "4deg", "4deg", "0deg"],
          }),
        },
        { scale: isSelected ? 1.02 : 1 },
        { scale: pressScale },
      ]
    : [
        { perspective: 850 },
        {
          rotateY: animValue.interpolate({
            inputRange: [0, 0.25, 0.5, 0.75, 1],
            outputRange: ["0deg", "-4.5deg", "0deg", "4.5deg", "0deg"],
          }),
        },
        {
          scale: animValue.interpolate({
            inputRange: [0, 0.5, 1],
            outputRange: [
              isSelected ? 1.02 : 1,
              isSelected ? 1.035 : 1.012,
              isSelected ? 1.02 : 1,
            ],
          }),
        },
        { scale: pressScale },
      ];

  const shimmerTranslateX = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [-cardWidth * 1.1, cardWidth * 1.45],
  });

  return (
    <AnimatedTouchableOpacity
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      activeOpacity={activeOpacity}
      style={[
        style,
        {
          opacity: isDimmed ? 0.52 : 1,
          transform: cardTransform,
        },
      ]}
    >
      <CardArtwork
        brand={brand}
        accentColor={accentColor}
        peekAnim={isCash ? peekAnim : null}
      />

      {children}

      {/* Light Shimmer Beam */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: -35,
          bottom: -35,
          width: 54,
          backgroundColor: tint,
          transform: [{ translateX: shimmerTranslateX }, { rotate: "22deg" }],
        }}
      />
    </AnimatedTouchableOpacity>
  );
}

const shimmerStyles = StyleSheet.create({
  beam: {
    position: "absolute",
    top: -30,
    left: 0,
    width: 44,
    height: 200,
  },
});

function CardArtwork({ brand, accentColor, peekAnim }) {
  if (brand?.id === "brand:cash") {
    const progress = peekAnim || new Animated.Value(0);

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
          {/* Two-Tone Banknote Paper Layer */}
          <View style={styles.pesoBodyLight100} />
          <View style={styles.pesoGuillocheWave100} />
          <View style={styles.pesoInnerFrame} />

          {/* Segmented Windowed Security Thread */}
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
          {/* Two-Tone Banknote Paper Layer */}
          <View style={styles.pesoBodyLight500} />
          <View style={styles.pesoGuillocheWave500} />
          <View style={styles.pesoInnerFrame} />

          {/* Segmented Windowed Security Thread */}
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
          {/* Two-Tone Polymer Banknote Field */}
          <View style={styles.pesoBodyLight1000} />
          <View style={styles.pesoGuillocheWave1000} />

          {/* Left Cream Serial Margin */}
          <View style={styles.pesoLeftPaperEdge}>
            <Text style={styles.pesoVerticalSerial} numberOfLines={1}>
              AA996234
            </Text>
          </View>

          {/* Engraved Guilloché Frame */}
          <View style={styles.pesoInnerFrameWithMargin} />

          {/* Top Header Micro-Banner */}
          <Text style={styles.pesoHeaderRepublic} numberOfLines={1}>
            REPUBLIKA NG PILIPINAS
          </Text>

          {/* Baybayin ("Pilipinas") Watermark Emblem */}
          <View style={styles.pesoSealCircle}>
            <Text style={styles.pesoBaybayinGlyph}>ᜉᜒ</Text>
          </View>

          {/* True See-Through Polymer Window (reveals dark leather beneath) */}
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

          {/* Top-Right Bold Denomination */}
          <Text style={styles.pesoCornerDenom1000}>1000</Text>
        </Animated.View>

        {/* Front Stitched Leather Pocket Flap */}
        <View style={styles.walletFrontPocket}>
          <View style={styles.walletPocketTopRim} />
          <View style={styles.walletPocketStitch} />
          <View style={styles.walletThumbNotch} />
        </View>
      </View>
    );
  }

  if (brand?.id === "brand:gcash") {
    return (
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={styles.gcashTriangle} />
        <View style={styles.gcashRing} />
        <View style={styles.cardDiagonalSheen} />
      </View>
    );
  }

  if (brand?.id === "brand:cimb") {
    return (
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={styles.cimbLeftCrimsonEdge} />
        <View style={styles.cimbChevronDark} />
        <View style={styles.cimbChevronGoldLine} />
        <View style={styles.cardDiagonalSheen} />
      </View>
    );
  }

  if (brand?.id === "brand:bpi") {
    return (
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={styles.bpiRayOne} />
        <View style={styles.bpiRayTwo} />
        <View style={styles.cardGlowBottomLeft} />
      </View>
    );
  }

  if (brand?.id === "brand:maribank") {
    return (
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={styles.mariTopArc} />
        <Text style={styles.mariWatermark}>MariBank</Text>
      </View>
    );
  }

  if (brand?.id === "brand:maya") {
    return (
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={styles.mayaGlow} />
        <Text style={styles.mayaWatermark}>m</Text>
      </View>
    );
  }

  if (brand?.id === "brand:bdo") {
    return (
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={styles.bdoBlockLeft} />
        <View style={styles.bdoBlockRight} />
        <View style={styles.cardDiagonalSheen} />
      </View>
    );
  }

  if (brand?.id === "brand:gotyme") {
    return (
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={styles.gotymeTealZone} />
        <View
          style={[styles.gotymeStripe, { top: 42, height: 2, opacity: 0.35 }]}
        />
        <View
          style={[styles.gotymeStripe, { top: 50, height: 2.5, opacity: 0.52 }]}
        />
        <View
          style={[styles.gotymeStripe, { top: 59, height: 3.5, opacity: 0.72 }]}
        />
        <View
          style={[styles.gotymeStripe, { top: 70, height: 5, opacity: 0.9 }]}
        />
      </View>
    );
  }

  if (brand?.id === "brand:savings") {
    return (
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={styles.savingsOuterDial} />
        <View style={styles.savingsMiddleRing} />
        <View style={styles.savingsInnerCore} />
        <View style={styles.cardDiagonalSheen} />
      </View>
    );
  }

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View
        style={[styles.cardGlowTopRight, { backgroundColor: accentColor }]}
      />
      <View style={styles.cardGlowBottomLeft} />
      <View style={styles.cardDiagonalSheen} />
    </View>
  );
}

function CardMark({ icon, brand, accentColor, size = 24 }) {
  const brandTitleColor =
    brand?.id === "brand:maya"
      ? "#00E07D"
      : brand?.id === "brand:gotyme"
        ? "#06E5D6"
        : "#FFFFFF";

  return (
    <WalletCardLogo
      icon={icon}
      activeStyle={brand}
      accentColor={accentColor}
      brandTitleColor={brandTitleColor}
      size={size}
    />
  );
}

export default function DashboardScreen({ onOpenCalendar }) {
  const { theme, hideBalances, setHideBalances } = useContext(ThemeContext);

  const [totalBalance, setTotalBalance] = useState(0);
  const [accounts, setAccounts] = useState([]);
  const [recentTransactions, setRecentTransactions] = useState([]);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [selectedWalletId, setSelectedWalletId] = useState(null);

  // Limit State
  const [showAllTransactions, setShowAllTransactions] = useState(false);
  const TRANSACTION_LIMIT = 5;

  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [accountModalVisible, setAccountModalVisible] = useState(false);
  const [editAccountModalVisible, setEditAccountModalVisible] = useState(false);
  const [transferModalVisible, setTransferModalVisible] = useState(false);

  // Wallet Management Sheet State
  const [walletActionModalVisible, setWalletActionModalVisible] =
    useState(false);
  const [activeWallet, setActiveWallet] = useState(null);

  const [selectedTx, setSelectedTx] = useState(null);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [selectedTxForDuplicate, setSelectedTxForDuplicate] = useState(null);

  // Custom In-App Alert State
  const [customAlert, setCustomAlert] = useState({
    visible: false,
    title: "",
    message: "",
    isConfirm: false,
    onConfirm: null,
  });

  const showAlert = (title, message, isConfirm = false, onConfirm = null) => {
    setCustomAlert({ visible: true, title, message, isConfirm, onConfirm });
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = () => {
    setTotalBalance(getTotalBalance());
    const loadedAccounts = getAllAccounts();
    setAccounts(loadedAccounts);
    setRecentTransactions(getAllTransactions());
  };

  const resetWalletFilter = () => {
    setShowAllTransactions(false);
    setSelectedWalletId(null);
  };

  const handleEdit = (item) => {
    setSelectedTx(item);
    setEditModalVisible(true);
  };

  const handleDuplicate = (item) => {
    setSelectedTxForDuplicate(item);
    setAddModalVisible(true);
  };

  const handleDelete = (item) => {
    showAlert(
      "Delete Transaction",
      `Are you sure you want to delete this ₱${item.amount} transaction?`,
      true,
      () => {
        deleteTransaction(item.id);
        loadDashboardData();
      },
    );
  };

  // Single tap toggles filtering Recent Activity by that wallet
  const handleSelectWalletFilter = (account) => {
    setShowAllTransactions(false);
    setSelectedWalletId((prev) => (prev === account.id ? null : account.id));
  };

  // Long press or tapping the 3-dot icon opens wallet management options
  const handleOpenWalletMenu = (account) => {
    setActiveWallet(account);
    setWalletActionModalVisible(true);
  };

  const handleMoveLeft = () => {
    if (!activeWallet) return;
    const index = accounts.findIndex((a) => a.id === activeWallet.id);
    if (index > 0) {
      const newAccounts = [...accounts];
      const temp = newAccounts[index];
      newAccounts[index] = newAccounts[index - 1];
      newAccounts[index - 1] = temp;
      updateAccountsOrder(newAccounts);
      loadDashboardData();
    }
    setWalletActionModalVisible(false);
  };

  const handleMoveRight = () => {
    if (!activeWallet) return;
    const index = accounts.findIndex((a) => a.id === activeWallet.id);
    if (index < accounts.length - 1) {
      const newAccounts = [...accounts];
      const temp = newAccounts[index];
      newAccounts[index] = newAccounts[index + 1];
      newAccounts[index + 1] = temp;
      updateAccountsOrder(newAccounts);
      loadDashboardData();
    }
    setWalletActionModalVisible(false);
  };

  const handleTriggerEdit = () => {
    setWalletActionModalVisible(false);
    setSelectedAccount(activeWallet);
    setEditAccountModalVisible(true);
  };

  const handleTriggerDelete = () => {
    setWalletActionModalVisible(false);
    showAlert(
      "Confirm Deletion",
      `Deleting "${activeWallet.name}" will remove all transactions linked to it. Continue?`,
      true,
      () => {
        if (selectedWalletId === activeWallet.id) {
          setSelectedWalletId(null);
        }
        deleteAccount(activeWallet.id);
        loadDashboardData();
      },
    );
  };

  const selectedWalletObj =
    accounts.find((a) => a.id === selectedWalletId) || null;

  const filteredTransactions = recentTransactions.filter((item) => {
    const matchesWallet =
      !selectedWalletId ||
      item.account_id === selectedWalletId ||
      item.to_account_id === selectedWalletId ||
      (selectedWalletObj &&
        (item.account_name === selectedWalletObj.name ||
          item.to_account_name === selectedWalletObj.name));

    const matchesType = filterType === "all" || item.type === filterType;
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      item.category_name?.toLowerCase().includes(query) ||
      item.account_name?.toLowerCase().includes(query) ||
      item.to_account_name?.toLowerCase().includes(query) ||
      item.note?.toLowerCase().includes(query);

    return matchesWallet && matchesType && matchesSearch;
  });

  const isSearchingOrFiltering =
    searchQuery.trim().length > 0 || filterType !== "all";
  const displayedTransactions =
    showAllTransactions || isSearchingOrFiltering
      ? filteredTransactions
      : filteredTransactions.slice(0, TRANSACTION_LIMIT);

  const activeWalletIndex = accounts.findIndex(
    (a) => a.id === activeWallet?.id,
  );
  const activeWalletVisual = activeWallet
    ? getCardVisualMeta(activeWallet, activeWalletIndex)
    : null;

  return (
    <View style={[styles.mainContainer, { backgroundColor: theme.bg }]}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Header Row */}
        <View style={styles.appHeader}>
          <View>
            <Text style={[styles.appName, { color: theme.text }]}>Trackly</Text>
            <Text style={[styles.appSubtitle, { color: theme.subText }]}>
              Overview & Activity
            </Text>
          </View>
          <TouchableOpacity
            style={[
              styles.headerIconButton,
              { backgroundColor: theme.cardBg, borderColor: theme.border },
            ]}
            onPress={onOpenCalendar}
            activeOpacity={0.8}
          >
            <Ionicons name="calendar-outline" size={24} color={theme.primary} />
          </TouchableOpacity>
        </View>

        {/* Net Worth Summary Card */}
        <View
          style={[
            styles.summaryCard,
            { backgroundColor: theme.cardBg, borderColor: theme.border },
          ]}
        >
          <View style={styles.summaryHeaderRow}>
            <Text style={[styles.summaryLabel, { color: theme.subText }]}>
              Total Net Balance
            </Text>
            <TouchableOpacity
              onPress={() => setHideBalances(!hideBalances)}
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
            {hideBalances ? "₱ ••••••" : formatCardCurrency(totalBalance)}
          </Text>
        </View>

        {/* Wallets Header & Action Buttons */}
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Your Wallets
          </Text>
          <View style={styles.walletActionBtnsRow}>
            {accounts.length >= 2 && (
              <TouchableOpacity
                onPress={() => setTransferModalVisible(true)}
                style={[
                  styles.smallAddBtn,
                  {
                    backgroundColor: theme.cardBg,
                    borderColor: theme.primary,
                    marginRight: 6,
                  },
                ]}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="swap-vertical"
                  size={14}
                  color={theme.primary}
                />
                <Text style={[styles.smallAddText, { color: theme.primary }]}>
                  Transfer
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              onPress={() => setAccountModalVisible(true)}
              style={[
                styles.smallAddBtn,
                { backgroundColor: theme.cardBg, borderColor: theme.primary },
              ]}
              activeOpacity={0.8}
            >
              <Ionicons name="add" size={16} color={theme.primary} />
              <Text style={[styles.smallAddText, { color: theme.primary }]}>
                Add Wallet
              </Text>
            </TouchableOpacity>
          </View>
        </View>
        <Text style={[styles.sectionSubtitle, { color: theme.subText }]}>
          {selectedWalletObj
            ? `Filtering by ${selectedWalletObj.name} · Tap again to reset`
            : "Tap a card to filter activity · Hold or tap ⋮ to manage"}
        </Text>

        {/* Physical Account Cards Carousel */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.accountsRow}
          contentContainerStyle={[
            styles.accountsRowContent,
            { paddingVertical: 6 },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {accounts.map((account, index) => {
            const { brand, bgColor, chipType, accentColor, lastFour } =
              getCardVisualMeta(account, index);
            const isSelected = selectedWalletId === account.id;
            const isDimmed = selectedWalletId !== null && !isSelected;
            const activeBorder = brand?.borderActive || "#FFFFFF";
            const isNegative = Number(account.balance) < 0;

            const titleColor =
              brand?.id === "brand:maya"
                ? "#00E07D"
                : brand?.id === "brand:gotyme"
                  ? "#06E5D6"
                  : "#FFFFFF";

            const isCash =
              brand?.id === "brand:cash" ||
              account?.icon === "brand:cash" ||
              String(account?.name || "")
                .trim()
                .toLowerCase() === "cash";

            const isSavings =
              brand?.id === "brand:savings" ||
              account?.icon === "brand:savings" ||
              String(account?.name || "")
                .trim()
                .toLowerCase() === "savings";

            const cardBg = isCash ? "#141518" : bgColor;

            const shimmerTint = isCash
              ? "rgba(253, 224, 71, 0.22)"
              : brand?.id === "brand:maya"
                ? "rgba(0, 224, 125, 0.16)"
                : brand?.id === "brand:gotyme"
                  ? "rgba(6, 229, 214, 0.16)"
                  : isSavings
                    ? "rgba(56, 189, 248, 0.18)"
                    : "rgba(255, 255, 255, 0.16)";

            return (
              <ShimmeringAccountCard
                key={account.id}
                cardWidth={214}
                delay={index * 700}
                tint={shimmerTint}
                isSelected={isSelected}
                isDimmed={isDimmed}
                isCash={isCash}
                brand={isCash ? BRAND_STYLES["brand:cash"] : brand}
                accentColor={accentColor}
                style={[
                  styles.physicalCard,
                  {
                    backgroundColor: cardBg,
                    borderColor: isSelected
                      ? activeBorder
                      : isCash
                        ? "rgba(148, 163, 184, 0.32)"
                        : "rgba(255, 255, 255, 0.2)",
                    borderTopColor: isSelected
                      ? activeBorder
                      : isCash
                        ? "rgba(255, 255, 255, 0.24)"
                        : "rgba(255, 255, 255, 0.34)",
                    borderWidth: isSelected ? 2 : 1,
                  },
                ]}
                onPress={() => handleSelectWalletFilter(account)}
                onLongPress={() => handleOpenWalletMenu(account)}
                activeOpacity={0.88}
              >
                {/* Top Row: Brand Mark + Account Name + Menu */}
                <View style={styles.cardTopRow}>
                  <View style={styles.cardBrandRow}>
                    <CardMark
                      icon={account.icon}
                      brand={isCash ? BRAND_STYLES["brand:cash"] : brand}
                      accentColor={accentColor}
                      size={24}
                    />
                    <Text
                      style={[styles.accountName, { color: titleColor }]}
                      numberOfLines={1}
                    >
                      {account.name}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => handleOpenWalletMenu(account)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    style={styles.cardMenuBtn}
                  >
                    <Ionicons
                      name="ellipsis-vertical"
                      size={14}
                      color="rgba(255, 255, 255, 0.85)"
                    />
                  </TouchableOpacity>
                </View>

                {/* Middle Row */}
                {isCash ? (
                  <View style={styles.cashCleanMiddleRow}>
                    {isSelected && (
                      <View style={styles.activeFilterBadge}>
                        <Text style={styles.activeFilterBadgeText}>
                          FILTERED
                        </Text>
                      </View>
                    )}
                  </View>
                ) : isSavings ? (
                  <View style={styles.savingsMiddleRow}>
                    <View style={styles.savingsPill}>
                      <Ionicons
                        name="shield-checkmark-outline"
                        size={11}
                        color="#FDE68A"
                      />
                      <Text style={styles.savingsPillText}>RESERVE VAULT</Text>
                    </View>

                    {isSelected && (
                      <View style={styles.activeFilterBadge}>
                        <Text style={styles.activeFilterBadgeText}>
                          FILTERED
                        </Text>
                      </View>
                    )}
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

                    <View style={styles.chipRightMeta}>
                      {isSelected && (
                        <View style={styles.activeFilterBadge}>
                          <Text style={styles.activeFilterBadgeText}>
                            FILTERED
                          </Text>
                        </View>
                      )}
                      <Ionicons
                        name="wifi"
                        size={15}
                        color="rgba(255, 255, 255, 0.78)"
                        style={styles.contactlessIcon}
                      />
                    </View>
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
                    <Text
                      style={[
                        styles.accountBalance,
                        !hideBalances && isNegative && { color: "#FECACA" },
                      ]}
                      numberOfLines={1}
                    >
                      {hideBalances
                        ? "₱ ••••••"
                        : formatCardCurrency(account.balance)}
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
                      <Text style={styles.cardDigitsText}>•••• {lastFour}</Text>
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
              </ShimmeringAccountCard>
            );
          })}
        </ScrollView>

        {/* Search Bar */}
        <View
          style={[
            styles.searchContainer,
            { backgroundColor: theme.cardBg, borderColor: theme.border },
          ]}
        >
          <Ionicons
            name="search"
            size={18}
            color={theme.subText}
            style={styles.searchIcon}
          />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder={
              selectedWalletObj
                ? `Search in ${selectedWalletObj.name}...`
                : "Search category, note, wallet..."
            }
            placeholderTextColor={theme.subText}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <Ionicons name="close-circle" size={18} color={theme.subText} />
            </TouchableOpacity>
          )}
        </View>

        {/* Filter Chips - Includes 'transfer' */}
        <View style={styles.filterRow}>
          {["all", "expense", "income", "transfer"].map((type) => (
            <TouchableOpacity
              key={type}
              style={[
                styles.filterChip,
                { backgroundColor: theme.cardBg, borderColor: theme.border },
                filterType === type && {
                  backgroundColor: theme.primary,
                  borderColor: theme.primary,
                },
              ]}
              onPress={() => setFilterType(type)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: theme.subText },
                  filterType === type && styles.activeFilterText,
                ]}
              >
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Recent Activity Header */}
        <View style={styles.rowBetween}>
          <View style={styles.activityTitleRow}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {selectedWalletObj
                ? `${selectedWalletObj.name} Activity`
                : "Recent Activity"}
            </Text>
            {selectedWalletObj && (
              <TouchableOpacity
                style={[
                  styles.clearWalletPill,
                  { backgroundColor: theme.cardBg, borderColor: theme.primary },
                ]}
                onPress={resetWalletFilter}
                activeOpacity={0.8}
              >
                <Text
                  style={[styles.clearWalletPillText, { color: theme.primary }]}
                >
                  All Wallets
                </Text>
                <Ionicons name="close" size={12} color={theme.primary} />
              </TouchableOpacity>
            )}
          </View>

          {filteredTransactions.length > TRANSACTION_LIMIT &&
            !isSearchingOrFiltering && (
              <TouchableOpacity
                onPress={() => setShowAllTransactions(!showAllTransactions)}
              >
                <Text style={[styles.seeAllText, { color: theme.primary }]}>
                  {showAllTransactions
                    ? "Show Less"
                    : `View All (${filteredTransactions.length})`}
                </Text>
              </TouchableOpacity>
            )}
        </View>
        <Text style={[styles.sectionSubtitle, { color: theme.subText }]}>
          Swipe any card left to Copy, Edit, or Delete
        </Text>

        {displayedTransactions.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.cardBg, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.emptyText, { color: theme.subText }]}>
              {selectedWalletObj
                ? `No transactions found for ${selectedWalletObj.name}.`
                : "No matching transactions found."}
            </Text>
            {selectedWalletObj && (
              <TouchableOpacity
                style={[styles.resetEmptyBtn, { borderColor: theme.primary }]}
                onPress={resetWalletFilter}
              >
                <Text
                  style={[styles.resetEmptyBtnText, { color: theme.primary }]}
                >
                  Show All Wallets
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : showAllTransactions || isSearchingOrFiltering ? (
          <View
            style={[
              styles.expandedActivityContainer,
              {
                backgroundColor: theme.cardBg,
                borderColor: theme.border,
              },
            ]}
          >
            <ScrollView
              nestedScrollEnabled={true}
              showsVerticalScrollIndicator={true}
              contentContainerStyle={styles.expandedActivityContent}
              keyboardShouldPersistTaps="handled"
            >
              {displayedTransactions.map((item) => (
                <SwipeableCard
                  key={item.id}
                  item={item}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onDuplicate={handleDuplicate}
                />
              ))}
            </ScrollView>
          </View>
        ) : (
          displayedTransactions.map((item) => (
            <SwipeableCard
              key={item.id}
              item={item}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onDuplicate={handleDuplicate}
            />
          ))
        )}
      </ScrollView>

      {/* Floating Action Button */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: theme.primary }]}
        onPress={() => {
          setSelectedTxForDuplicate(null);
          setAddModalVisible(true);
        }}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={26} color="#FFFFFF" />
      </TouchableOpacity>

      {/* Custom Wallet Action Sheet Modal */}
      <Modal
        visible={walletActionModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setWalletActionModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.sheetOverlay}
          activeOpacity={1}
          onPress={() => setWalletActionModalVisible(false)}
        >
          <View
            style={[
              styles.sheetContent,
              { backgroundColor: theme.cardBg, borderColor: theme.border },
            ]}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 2,
                gap: 8,
              }}
            >
              <CardMark
                icon={activeWallet?.icon}
                brand={activeWalletVisual?.brand}
                accentColor={activeWalletVisual?.accentColor || theme.primary}
                size={24}
              />
              <Text style={[styles.sheetTitle, { color: theme.text }]}>
                {activeWallet?.name}
              </Text>
            </View>
            <Text style={[styles.sheetSubtitle, { color: theme.subText }]}>
              Manage wallet options & position
            </Text>

            <View style={styles.sheetActionList}>
              <TouchableOpacity
                style={[
                  styles.sheetActionItem,
                  { backgroundColor: theme.inputBg, borderColor: theme.border },
                ]}
                onPress={() => {
                  setWalletActionModalVisible(false);
                  if (activeWallet) {
                    setSelectedWalletId(activeWallet.id);
                    setShowAllTransactions(false);
                  }
                }}
              >
                <Ionicons
                  name="filter-outline"
                  size={16}
                  color={theme.primary}
                />
                <Text style={[styles.sheetActionText, { color: theme.text }]}>
                  Filter Activity by Wallet
                </Text>
              </TouchableOpacity>

              {activeWalletIndex > 0 && (
                <TouchableOpacity
                  style={[
                    styles.sheetActionItem,
                    {
                      backgroundColor: theme.inputBg,
                      borderColor: theme.border,
                    },
                  ]}
                  onPress={handleMoveLeft}
                >
                  <Ionicons name="arrow-back" size={16} color={theme.primary} />
                  <Text style={[styles.sheetActionText, { color: theme.text }]}>
                    Move Left
                  </Text>
                </TouchableOpacity>
              )}

              {activeWalletIndex < accounts.length - 1 && (
                <TouchableOpacity
                  style={[
                    styles.sheetActionItem,
                    {
                      backgroundColor: theme.inputBg,
                      borderColor: theme.border,
                    },
                  ]}
                  onPress={handleMoveRight}
                >
                  <Ionicons
                    name="arrow-forward"
                    size={16}
                    color={theme.primary}
                  />
                  <Text style={[styles.sheetActionText, { color: theme.text }]}>
                    Move Right
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[
                  styles.sheetActionItem,
                  { backgroundColor: theme.inputBg, borderColor: theme.border },
                ]}
                onPress={handleTriggerEdit}
              >
                <Ionicons
                  name="create-outline"
                  size={16}
                  color={theme.primary}
                />
                <Text style={[styles.sheetActionText, { color: theme.text }]}>
                  Edit Wallet
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.sheetActionItem,
                  {
                    backgroundColor: "rgba(239, 68, 68, 0.1)",
                    borderColor: "#EF4444",
                  },
                ]}
                onPress={handleTriggerDelete}
              >
                <Ionicons name="trash-outline" size={16} color="#EF4444" />
                <Text style={[styles.sheetActionText, { color: "#EF4444" }]}>
                  Delete Wallet
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* --- CUSTOM IN-APP ALERT DIALOG --- */}
      <Modal
        transparent={true}
        visible={customAlert.visible}
        animationType="fade"
        onRequestClose={() =>
          setCustomAlert({ ...customAlert, visible: false })
        }
      >
        <View style={styles.alertOverlay}>
          <View
            style={[
              styles.alertBox,
              { backgroundColor: theme.cardBg, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.alertTitle, { color: theme.text }]}>
              {customAlert.title}
            </Text>
            <Text style={[styles.alertMessage, { color: theme.subText }]}>
              {customAlert.message}
            </Text>

            <View style={styles.alertButtonRow}>
              {customAlert.isConfirm && (
                <TouchableOpacity
                  style={[
                    styles.alertBtn,
                    {
                      backgroundColor: theme.inputBg,
                      borderColor: theme.border,
                      borderWidth: 1,
                      flex: 1,
                    },
                  ]}
                  onPress={() =>
                    setCustomAlert({
                      visible: false,
                      title: "",
                      message: "",
                      isConfirm: false,
                      onConfirm: null,
                    })
                  }
                  activeOpacity={0.8}
                >
                  <Text style={[styles.alertBtnText, { color: theme.text }]}>
                    Cancel
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[
                  styles.alertBtn,
                  {
                    backgroundColor: customAlert.isConfirm
                      ? "#EF4444"
                      : theme.primary,
                    flex: 1,
                  },
                ]}
                onPress={() => {
                  const action = customAlert.onConfirm;
                  setCustomAlert({
                    visible: false,
                    title: "",
                    message: "",
                    isConfirm: false,
                    onConfirm: null,
                  });
                  if (action) action();
                }}
                activeOpacity={0.85}
              >
                <Text style={styles.alertBtnText}>
                  {customAlert.isConfirm ? "Delete" : "OK"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modals */}
      <AddTransactionModal
        visible={addModalVisible}
        initialData={selectedTxForDuplicate}
        onClose={() => {
          setAddModalVisible(false);
          setSelectedTxForDuplicate(null);
        }}
        onSuccess={loadDashboardData}
      />

      <EditTransactionModal
        visible={editModalVisible}
        transaction={selectedTx}
        onClose={() => setEditModalVisible(false)}
        onSuccess={loadDashboardData}
      />

      <AddAccountModal
        visible={accountModalVisible}
        onClose={() => setAccountModalVisible(false)}
        onSuccess={loadDashboardData}
      />

      <EditAccountModal
        visible={editAccountModalVisible}
        account={selectedAccount}
        onClose={() => setEditAccountModalVisible(false)}
        onSuccess={loadDashboardData}
      />

      <TransferModal
        visible={transferModalVisible}
        onClose={() => setTransferModalVisible(false)}
        accounts={accounts}
        onTransferSuccess={loadDashboardData}
        theme={theme}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: { flex: 1 },
  container: { flex: 1 },
  content: { padding: 14, paddingTop: 45, paddingBottom: 90 },
  appHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  appName: {
    fontSize: 22,
    fontWeight: "700",
  },
  appSubtitle: {
    fontSize: 11,
  },
  headerIconButton: {
    width: 42,
    height: 42,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
  },
  summaryCard: {
    padding: 18,
    borderRadius: 12,
    marginBottom: 14,
    borderLeftWidth: 3,
    borderLeftColor: "#8B5CF6",
    borderWidth: 1,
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
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 2,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  seeAllText: { fontSize: 12, fontWeight: "600" },
  walletActionBtnsRow: { flexDirection: "row", alignItems: "center" },
  smallAddBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  smallAddText: { fontSize: 11, fontWeight: "600", marginLeft: 3 },
  sectionSubtitle: { fontSize: 11, marginBottom: 10 },
  accountsRow: { marginBottom: 14 },
  accountsRowContent: { paddingVertical: 6, paddingRight: 6 },
  physicalCard: {
    width: 214,
    height: 128,
    borderRadius: 16,
    padding: 14,
    marginRight: 12,
    justifyContent: "space-between",
    overflow: "hidden",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.24,
    shadowRadius: 6,
  },
  cardGlowTopRight: {
    position: "absolute",
    top: -36,
    right: -28,
    width: 110,
    height: 110,
    borderRadius: 55,
    opacity: 0.35,
  },
  cardGlowBottomLeft: {
    position: "absolute",
    bottom: -44,
    left: -30,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(0, 0, 0, 0.2)",
  },
  cardDiagonalSheen: {
    position: "absolute",
    top: -20,
    left: 55,
    width: 46,
    height: 180,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    transform: [{ rotate: "24deg" }],
  },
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
    height: 68,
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
  cashCurrencyPill: {
    backgroundColor: "rgba(0, 0, 0, 0.34)",
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: "rgba(203, 213, 225, 0.28)",
  },
  cashCurrencyPillText: {
    color: "#E2E8F0",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.7,
  },
  gcashTriangle: {
    position: "absolute",
    right: -18,
    top: 10,
    width: 96,
    height: 96,
    backgroundColor: "rgba(255, 255, 255, 0.11)",
    transform: [{ rotate: "35deg" }],
  },
  gcashRing: {
    position: "absolute",
    bottom: -36,
    left: -24,
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 10,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  bpiRayOne: {
    position: "absolute",
    top: -20,
    right: -10,
    width: 150,
    height: 36,
    backgroundColor: "rgba(255, 255, 255, 0.07)",
    transform: [{ rotate: "-18deg" }],
  },
  bpiRayTwo: {
    position: "absolute",
    bottom: 8,
    left: -20,
    width: 160,
    height: 28,
    backgroundColor: "rgba(251, 191, 36, 0.07)",
    transform: [{ rotate: "14deg" }],
  },
  mariTopArc: {
    position: "absolute",
    top: -38,
    right: -24,
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
  },
  mariWatermark: {
    position: "absolute",
    right: 12,
    top: 38,
    fontSize: 22,
    fontWeight: "900",
    color: "rgba(255, 255, 255, 0.14)",
    letterSpacing: -0.5,
  },
  mayaGlow: {
    position: "absolute",
    top: -40,
    right: -30,
    width: 115,
    height: 115,
    borderRadius: 58,
    backgroundColor: "rgba(0, 224, 125, 0.12)",
  },
  mayaWatermark: {
    position: "absolute",
    left: 12,
    bottom: -14,
    fontSize: 64,
    fontWeight: "900",
    color: "rgba(255, 255, 255, 0.06)",
  },
  bdoBlockLeft: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 92,
    height: 128,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
  },
  bdoBlockRight: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 105,
    height: 62,
    backgroundColor: "rgba(0, 0, 0, 0.14)",
  },
  gotymeTealZone: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 44,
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
    width: 5,
    backgroundColor: "#991B1B",
  },
  cimbChevronDark: {
    position: "absolute",
    right: 22,
    top: 20,
    width: 56,
    height: 56,
    borderRightWidth: 12,
    borderTopWidth: 12,
    borderColor: "rgba(255, 255, 255, 0.09)",
    transform: [{ rotate: "45deg" }],
  },
  cimbChevronGoldLine: {
    position: "absolute",
    right: 34,
    top: 27,
    width: 42,
    height: 42,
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
  savingsOuterDial: {
    position: "absolute",
    right: -28,
    bottom: -28,
    width: 124,
    height: 124,
    borderRadius: 62,
    borderWidth: 1.5,
    borderColor: "rgba(253, 230, 138, 0.22)",
  },
  savingsMiddleRing: {
    position: "absolute",
    right: -12,
    bottom: -12,
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "rgba(56, 189, 248, 0.28)",
  },
  savingsInnerCore: {
    position: "absolute",
    right: 4,
    bottom: 4,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderWidth: 1,
    borderColor: "rgba(253, 230, 138, 0.16)",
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
    marginRight: 6,
    gap: 7,
  },
  brandBadge: {
    backgroundColor: "rgba(0, 0, 0, 0.25)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    paddingHorizontal: 3,
  },
  brandBadgeText: {
    fontWeight: "900",
    letterSpacing: 0.2,
  },
  cardIconPill: {
    backgroundColor: "rgba(255, 255, 255, 0.18)",
    justifyContent: "center",
    alignItems: "center",
  },
  accountName: {
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  cardMenuBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(0, 0, 0, 0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  chipRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  emvChip: {
    width: 30,
    height: 22,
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
  chipRightMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  activeFilterBadge: {
    backgroundColor: "rgba(255, 255, 255, 0.24)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  activeFilterBadgeText: {
    color: "#FFFFFF",
    fontSize: 8.5,
    fontWeight: "800",
    letterSpacing: 0.6,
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
    fontSize: 8.5,
    fontWeight: "700",
    letterSpacing: 0.7,
    marginBottom: 1,
  },
  accountBalance: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  cardDigitsBox: {
    alignItems: "flex-end",
  },
  cardDigitsText: {
    color: "rgba(255, 255, 255, 0.82)",
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 0.8,
    marginBottom: 3,
  },
  cardCircles: {
    flexDirection: "row",
    alignItems: "center",
  },
  cardCircle: {
    width: 14,
    height: 14,
    borderRadius: 7,
    opacity: 0.88,
  },
  activityTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  clearWalletPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    gap: 3,
  },
  clearWalletPillText: {
    fontSize: 11,
    fontWeight: "600",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 8,
    paddingHorizontal: 10,
    marginBottom: 10,
    borderWidth: 1,
    height: 40,
  },
  searchIcon: { marginRight: 6 },
  searchInput: { flex: 1, fontSize: 13 },
  filterRow: { flexDirection: "row", gap: 6, marginBottom: 14 },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  filterText: { fontSize: 11, fontWeight: "600" },
  activeFilterText: { color: "#FFFFFF", fontWeight: "700" },
  emptyCard: {
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    borderWidth: 1,
    gap: 10,
  },
  emptyText: { textAlign: "center", fontSize: 12 },
  resetEmptyBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  resetEmptyBtnText: {
    fontSize: 12,
    fontWeight: "600",
  },
  fab: {
    position: "absolute",
    bottom: 20,
    right: 20,
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  sheetOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  sheetContent: {
    width: "100%",
    maxWidth: 320,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    elevation: 5,
  },
  sheetTitle: { fontSize: 18, fontWeight: "700" },
  sheetSubtitle: { fontSize: 12, marginBottom: 16 },
  sheetActionList: { gap: 8 },
  sheetActionItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    gap: 10,
  },
  sheetActionText: { fontSize: 14, fontWeight: "600" },

  // Custom Alert Styles
  alertOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  alertBox: {
    width: "100%",
    maxWidth: 300,
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    alignItems: "center",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 8,
    textAlign: "center",
  },
  alertMessage: {
    fontSize: 13,
    textAlign: "center",
    marginBottom: 20,
    lineHeight: 18,
  },
  alertButtonRow: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  alertBtn: {
    height: 40,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  alertBtnText: {
    fontWeight: "700",
    fontSize: 13,
    color: "#FFFFFF",
  },
  expandedActivityContainer: {
    height: 360,
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
  },
  expandedActivityContent: {
    padding: 8,
  },
});
