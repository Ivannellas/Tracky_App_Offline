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
import SwipeableBalanceCard from "../components/SwipeableBalanceCard";
import VaultScreen from "../../vault/screens/VaultScreen";
import {
  getIncludeVaultInNetBalance,
  getTotalVaultBalance,
} from "../../../api/vaultsRepo";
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

function CardArtwork({ brand, accentColor }) {
  if (brand?.id === "brand:cash") {
    return (
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {/* Soft Mint-Sunburst Glow */}
        <View style={styles.walletMintGlow} />
        <View style={styles.walletMintBubble} />

        {/* Outer Cream-Mint Dashed Stitching */}
        <View style={styles.walletBackStitch} />

        {/* Cute Side Snap Strap with Happy Gold Coin Button */}
        <View style={styles.walletSnapStrap}>
          <View style={styles.walletSnapStrapStitch} />
          <View style={styles.walletSnapRivet}>
            <Text style={styles.walletCoinFace}>₱</Text>
          </View>
        </View>

        {/* Fresh Jade-Mint Front Pocket with Cute Curved Notch */}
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

  // Vault Depth Transition State (0 = Dashboard, 1 = Vault)
  const [isVaultOpen, setIsVaultOpen] = useState(false);
  const [vaultTotal, setVaultTotal] = useState(0);
  const [includeVaultInNet, setIncludeVaultInNet] = useState(false);
  const vaultTransitionAnim = useRef(new Animated.Value(0)).current;

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [selectedWalletId, setSelectedWalletId] = useState(null);

  // Center Lock/Unlock Visual Indicator State
  // mode: null | 'unlocking' | 'locking'
  const [lockBadgeMode, setLockBadgeMode] = useState(null);
  const [lockBadgeClosed, setLockBadgeClosed] = useState(true);
  const badgeOpacity = useRef(new Animated.Value(0)).current;
  const badgeScale = useRef(new Animated.Value(0.85)).current;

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

  const playCenterLockCue = (mode, onHalfwaySwitch, onComplete) => {
    const isUnlocking = mode === "unlocking";
    setLockBadgeMode(mode);
    setLockBadgeClosed(isUnlocking); // Starts closed when unlocking; starts open when locking
    badgeOpacity.setValue(0);
    badgeScale.setValue(0.88);

    // Phase 1: Privacy veil obscures the screen + center padlock appears (160ms)
    Animated.parallel([
      Animated.timing(badgeOpacity, {
        toValue: 1,
        duration: 160,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(badgeScale, {
        toValue: 1,
        friction: 7,
        tension: 120,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Phase 2: Screen is fully obscured — swap Vault/Dashboard behind the veil
      if (onHalfwaySwitch) onHalfwaySwitch();

      // Phase 3: Snap the center padlock open/closed while still obscured (160ms)
      setTimeout(() => {
        setLockBadgeClosed(!isUnlocking);

        // Phase 4: Hold unlocked/locked state briefly (180ms), then clear the blur veil (220ms)
        setTimeout(() => {
          Animated.timing(badgeOpacity, {
            toValue: 0,
            duration: 220,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }).start(() => {
            setLockBadgeMode(null);
            if (onComplete) onComplete();
          });
        }, 180);
      }, 160);
    });
  };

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
    setVaultTotal(getTotalVaultBalance());
    setIncludeVaultInNet(getIncludeVaultInNetBalance());
  };

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (nextAppState !== "active" && isVaultOpen) {
        loadDashboardData();
        vaultTransitionAnim.setValue(0);
        setLockBadgeMode(null);
        setIsVaultOpen(false);
      }
    });

    return () => subscription.remove();
  }, [isVaultOpen]);

  const handleFlipToVault = () => {
    playCenterLockCue("unlocking", () => {
      setIsVaultOpen(true);
      vaultTransitionAnim.setValue(0);
      Animated.timing(vaultTransitionAnim, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    });
  };

  const handleFlipToDashboard = () => {
    loadDashboardData();
    playCenterLockCue("locking", () => {
      Animated.timing(vaultTransitionAnim, {
        toValue: 0,
        duration: 260,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }).start(() => {
        setIsVaultOpen(false);
      });
    });
  };

  const vaultScale = vaultTransitionAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.94, 1],
  });

  const vaultOpacity = vaultTransitionAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const dashboardScale = vaultTransitionAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.96],
  });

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

  const handleSelectWalletFilter = (account) => {
    setShowAllTransactions(false);
    setSelectedWalletId((prev) => (prev === account.id ? null : account.id));
  };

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

  const displayedNetBalance =
    (Number(totalBalance) || 0) + (includeVaultInNet ? vaultTotal : 0);

  return (
    <View style={[styles.mainContainer, { backgroundColor: theme.bg }]}>
      <Animated.View
        style={[
          styles.mainContainer,
          {
            backgroundColor: theme.bg,
            transform: [{ scale: dashboardScale }],
          },
        ]}
        pointerEvents={isVaultOpen ? "none" : "auto"}
      >
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top Header Row */}
          <View style={styles.appHeader}>
            <View>
              <Text style={[styles.appName, { color: theme.text }]}>
                Trackly
              </Text>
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
              <Ionicons
                name="calendar-outline"
                size={24}
                color={theme.primary}
              />
            </TouchableOpacity>
          </View>

          {/* Swipeable Net Worth Summary Card */}
          <SwipeableBalanceCard
            theme={theme}
            totalBalanceFormatted={formatCardCurrency(displayedNetBalance)}
            vaultBalanceFormatted={formatCardCurrency(vaultTotal)}
            includeVaultInNet={includeVaultInNet}
            hideBalances={hideBalances}
            onToggleHideBalances={() => setHideBalances(!hideBalances)}
            onUnlockVault={handleFlipToVault}
          />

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
                  {
                    backgroundColor: theme.cardBg,
                    borderColor: theme.primary,
                  },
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
                      backgroundColor: isCash ? "#064E3B" : cardBg,
                      borderColor: isSelected
                        ? activeBorder
                        : isCash
                          ? "rgba(110, 231, 183, 0.45)"
                          : "rgba(255, 255, 255, 0.2)",
                      borderTopColor: isSelected
                        ? activeBorder
                        : isCash
                          ? "rgba(167, 243, 208, 0.55)"
                          : "rgba(255, 255, 255, 0.34)",
                      borderWidth: isSelected ? 2 : 1,
                    },
                  ]}
                  onPress={() => handleSelectWalletFilter(account)}
                  onLongPress={() => handleOpenWalletMenu(account)}
                  activeOpacity={0.88}
                >
                  {/* Luxury Espresso & Saddle Leather Wallet Artwork */}
                  {isCash && (
                    <>
                      {/* Warm top-left leather sheen */}
                      <View
                        style={styles.walletLeatherSheen}
                        pointerEvents="none"
                      />

                      {/* Outer perimeter amber saddle-stitch */}
                      <View
                        style={styles.walletBackStitch}
                        pointerEvents="none"
                      />

                      {/* Subtle embossed vertical bifold crease */}
                      <View
                        style={styles.walletBifoldCrease}
                        pointerEvents="none"
                      />

                      {/* Right-side stitched leather snap strap + brass button */}
                      <View style={styles.walletSnapStrap} pointerEvents="none">
                        <View style={styles.walletSnapStrapStitch} />
                        <View style={styles.walletSnapRivet}>
                          <View style={styles.walletSnapRivetCore} />
                        </View>
                      </View>

                      {/* Warm cocoa front leather pocket with thumb notch */}
                      <View
                        style={styles.walletFrontPocket}
                        pointerEvents="none"
                      >
                        <View style={styles.walletPocketTopRim} />
                        <View style={styles.walletThumbNotch} />
                        <View style={styles.walletPocketStitch} />
                      </View>
                    </>
                  )}

                  {/* Top Row: Brand Mark + Account Name + Menu */}
                  <View style={[styles.cardTopRow, { zIndex: 5 }]}>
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
                    <View style={[styles.cashCleanMiddleRow, { zIndex: 5 }]}>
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
                        <Text style={styles.savingsPillText}>
                          RESERVE VAULT
                        </Text>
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
                  <View style={[styles.cardBottomRow, { zIndex: 5 }]}>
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
                      <View style={styles.cashCurrencyPill}>
                        <Text style={styles.cashCurrencyPillText}>PHP</Text>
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
                        <Text style={styles.cardDigitsText}>
                          •••• {lastFour}
                        </Text>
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
                  {
                    backgroundColor: theme.cardBg,
                    borderColor: theme.border,
                  },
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
                    {
                      backgroundColor: theme.cardBg,
                      borderColor: theme.primary,
                    },
                  ]}
                  onPress={resetWalletFilter}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.clearWalletPillText,
                      { color: theme.primary },
                    ]}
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
                    {
                      backgroundColor: theme.inputBg,
                      borderColor: theme.border,
                    },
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
                    <Ionicons
                      name="arrow-back"
                      size={16}
                      color={theme.primary}
                    />
                    <Text
                      style={[styles.sheetActionText, { color: theme.text }]}
                    >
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
                    <Text
                      style={[styles.sheetActionText, { color: theme.text }]}
                    >
                      Move Right
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={[
                    styles.sheetActionItem,
                    {
                      backgroundColor: theme.inputBg,
                      borderColor: theme.border,
                    },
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
      </Animated.View>
      {/* Vault Layer (scales & fades symmetrically on Unlock & Lock) */}
      {isVaultOpen && (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: theme.bg,
              opacity: vaultOpacity,
              transform: [{ scale: vaultScale }],
              zIndex: 20,
            },
          ]}
        >
          <VaultScreen
            accounts={accounts}
            onLockAndFlipBack={handleFlipToDashboard}
            onVaultDataChanged={loadDashboardData}
          />
        </Animated.View>
      )}

      {/* Full-Screen Privacy Veil + Center Lock / Unlock Cue */}
      <Modal
        visible={lockBadgeMode !== null}
        transparent
        animationType="none"
        statusBarTranslucent
      >
        <Animated.View
          style={[
            styles.centerBadgeOverlay,
            {
              backgroundColor: theme.bg,
              opacity: badgeOpacity,
            },
          ]}
          pointerEvents="none"
        >
          <Animated.View
            style={[
              styles.floatingLockContainer,
              { transform: [{ scale: badgeScale }] },
            ]}
          >
            <View
              style={[
                styles.centerBadgeIconWrap,
                {
                  backgroundColor: lockBadgeClosed
                    ? theme.primary
                    : theme.cardBg,
                  borderColor: lockBadgeClosed ? theme.primary : theme.border,
                },
              ]}
            >
              <Ionicons
                name={lockBadgeClosed ? "lock-closed" : "lock-open-outline"}
                size={30}
                color={lockBadgeClosed ? "#FFFFFF" : theme.primary}
              />
            </View>
            <Text style={[styles.centerBadgeText, { color: theme.text }]}>
              {lockBadgeMode === "unlocking"
                ? lockBadgeClosed
                  ? "Unlocking..."
                  : "Vault Unlocked"
                : lockBadgeClosed
                  ? "Vault Locked"
                  : "Locking..."}
            </Text>
          </Animated.View>
        </Animated.View>
      </Modal>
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

  // Cute & Uplifting Mint-Emerald Wallet Styles (Cash Account)
  walletMintGlow: {
    position: "absolute",
    top: -32,
    left: -18,
    width: 135,
    height: 115,
    borderRadius: 65,
    backgroundColor: "rgba(52, 211, 153, 0.22)",
  },
  walletMintBubble: {
    position: "absolute",
    top: 14,
    right: 36,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(253, 224, 71, 0.12)",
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
    borderColor: "rgba(167, 243, 208, 0.45)",
  },
  walletSnapStrap: {
    position: "absolute",
    right: -2,
    top: 41,
    width: 38,
    height: 24,
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
    backgroundColor: "#047857",
    borderWidth: 1,
    borderRightWidth: 0,
    borderColor: "rgba(167, 243, 208, 0.55)",
    justifyContent: "center",
    paddingLeft: 6,
    zIndex: 4,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: -1, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  walletSnapStrapStitch: {
    position: "absolute",
    top: 2.5,
    bottom: 2.5,
    left: 3,
    right: 0,
    borderTopLeftRadius: 9.5,
    borderBottomLeftRadius: 9.5,
    borderWidth: 0.8,
    borderRightWidth: 0,
    borderStyle: "dashed",
    borderColor: "rgba(236, 253, 245, 0.5)",
  },
  walletSnapRivet: {
    width: 13,
    height: 13,
    borderRadius: 6.5,
    backgroundColor: "#FACC15",
    borderWidth: 1.2,
    borderColor: "#FEF9C3",
    justifyContent: "center",
    alignItems: "center",
  },
  walletCoinFace: {
    fontSize: 7.5,
    fontWeight: "900",
    color: "#713F12",
    lineHeight: 8.5,
  },
  walletFrontPocket: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 68,
    backgroundColor: "#059669",
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
    borderTopWidth: 1.5,
    borderTopColor: "#6EE7B7",
    zIndex: 3,
    elevation: 4,
    shadowColor: "#022C22",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
  },
  walletPocketTopRim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 1.5,
    backgroundColor: "rgba(236, 253, 245, 0.35)",
  },
  walletPocketStitch: {
    position: "absolute",
    top: 5,
    left: 6,
    right: 6,
    bottom: 4,
    borderTopLeftRadius: 11,
    borderTopRightRadius: 11,
    borderBottomLeftRadius: 11,
    borderBottomRightRadius: 11,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "rgba(236, 253, 245, 0.48)",
  },
  walletThumbNotch: {
    position: "absolute",
    top: -1,
    alignSelf: "center",
    width: 40,
    height: 10,
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 14,
    backgroundColor: "#064E3B",
    borderBottomWidth: 1.2,
    borderLeftWidth: 1.2,
    borderRightWidth: 1.2,
    borderColor: "#6EE7B7",
  },
  cashCurrencyPill: {
    backgroundColor: "rgba(6, 78, 59, 0.55)",
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(167, 243, 208, 0.5)",
  },
  cashCurrencyPillText: {
    color: "#ECFDF5",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.7,
  },
  cashCleanMiddleRow: {
    minHeight: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },

  // Bank & E-Wallet Card Artwork Styles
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

  // Savings / Vault Card Artwork Styles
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

  // Shared Card Layout Styles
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

  // Recent Activity & Filters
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

  // Action Sheet & Custom Alert Styles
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

  // Vault Privacy Veil & Center Padlock Styles
  centerBadgeOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 999,
    elevation: 99,
  },
  floatingLockContainer: {
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  centerBadgeIconWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1.5,
    justifyContent: "center",
    alignItems: "center",
  },
  centerBadgeText: {
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
});
