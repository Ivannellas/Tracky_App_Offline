import React, { useState, useEffect, useCallback, useContext, useRef } from "react";
import {
  Animated,
  Modal,
  PanResponder,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ThemeContext } from "../../../context/ThemeContext";
import {
  createVault,
  deleteVault,
  depositToVault,
  getAllVaults,
  getIncludeVaultInNetBalance,
  getVaultTransactions,
  setIncludeVaultInNetBalance,
  transferFromVaultToAccount,
  updateVault,
} from "../../../api/vaultsRepo";

export default function VaultScreen({
  accounts = [],
  onLockAndFlipBack,
  onVaultDataChanged,
}) {
  const { theme, hideBalances, setHideBalances } = useContext(ThemeContext);

  const [vaults, setVaults] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [includeInNet, setIncludeInNet] = useState(false);
  const [isLockedVisual, setIsLockedVisual] = useState(false);

  // Subtle interactive drag-right offset for edge swipe-back
  const swipeX = useRef(new Animated.Value(0)).current;

  // Modals
  const [depositModalVisible, setDepositModalVisible] = useState(false);
  const [withdrawModalVisible, setWithdrawModalVisible] = useState(false);
  const [vaultFormModalVisible, setVaultFormModalVisible] = useState(false);
  const [vaultMenuVisible, setVaultMenuVisible] = useState(false);

  // Deposit / Withdraw Form State
  const [selectedVaultId, setSelectedVaultId] = useState(null);
  const [depositMode, setDepositMode] = useState("cash"); // 'cash' | 'account'
  const [selectedAccountId, setSelectedAccountId] = useState(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  // Create / Edit Vault Form State
  const [editingVault, setEditingVault] = useState(null);
  const [activeVaultForMenu, setActiveVaultForMenu] = useState(null);
  const [vaultNameInput, setVaultNameInput] = useState("");
  const [vaultTargetInput, setVaultTargetInput] = useState("");

  // In-App Alert State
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

  const loadVaultState = useCallback(() => {
    const loadedVaults = getAllVaults();
    const loadedTx = getVaultTransactions(40);
    const includeSetting = getIncludeVaultInNetBalance();

    setVaults(loadedVaults);
    setTransactions(loadedTx);
    setIncludeInNet(includeSetting);

    if (loadedVaults.length > 0 && !selectedVaultId) {
      setSelectedVaultId(loadedVaults[0].id);
    }
    if (accounts.length > 0 && !selectedAccountId) {
      setSelectedAccountId(accounts[0].id);
    }
  }, [accounts, selectedVaultId, selectedAccountId]);

  useEffect(() => {
    loadVaultState();
  }, [loadVaultState]);

  const handleLockVault = useCallback(() => {
    if (isLockedVisual) return;
    setIsLockedVisual(true);
    onLockAndFlipBack?.();
  }, [isLockedVisual, onLockAndFlipBack]);

  // Left-edge swipe right to lock & return smoothly
  const edgeSwipeResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        const startX = evt.nativeEvent.pageX - gestureState.dx;
        return (
          startX < 36 &&
          gestureState.dx > 12 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.5
        );
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dx > 0) {
          swipeX.setValue(Math.min(120, gestureState.dx * 0.55));
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx > 75) {
          handleLockVault();
        } else {
          Animated.spring(swipeX, {
            toValue: 0,
            useNativeDriver: true,
            speed: 24,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(swipeX, {
          toValue: 0,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  const totalVaultBalance = vaults.reduce(
    (sum, v) => sum + (Number(v.balance) || 0),
    0
  );

  const handleToggleIncludeInNet = (val) => {
    setIncludeInNet(val);
    setIncludeVaultInNetBalance(val);
    onVaultDataChanged?.();
  };

  const openDepositModal = (vaultId = null) => {
    setSelectedVaultId(vaultId || vaults[0]?.id || null);
    setSelectedAccountId(accounts[0]?.id || null);
    setDepositMode("cash");
    setAmount("");
    setNote("");
    setDepositModalVisible(true);
  };

  const openWithdrawModal = (vaultId = null) => {
    setSelectedVaultId(vaultId || vaults[0]?.id || null);
    setSelectedAccountId(accounts[0]?.id || null);
    setAmount("");
    setNote("");
    setWithdrawModalVisible(true);
  };

  const openCreateVaultModal = () => {
    setEditingVault(null);
    setVaultNameInput("");
    setVaultTargetInput("");
    setVaultFormModalVisible(true);
  };

  const openEditVaultModal = (vault) => {
    setVaultMenuVisible(false);
    setEditingVault(vault);
    setVaultNameInput(vault.name);
    setVaultTargetInput(
      Number(vault.target_amount) > 0 ? String(vault.target_amount) : ""
    );
    setVaultFormModalVisible(true);
  };

  const handleDeleteVault = (vault) => {
    setVaultMenuVisible(false);
    showAlert(
      "Delete Vault",
      `Remove "${vault.name}" and its transaction history?`,
      true,
      () => {
        try {
          deleteVault(vault.id);
          if (selectedVaultId === vault.id) setSelectedVaultId(null);
          loadVaultState();
        } catch (err) {
          showAlert("Vault Not Empty", err.message);
        }
      }
    );
  };

  const handleConfirmDeposit = () => {
    try {
      const sourceAccount =
        depositMode === "account"
          ? accounts.find((a) => a.id === selectedAccountId)
          : null;

      if (depositMode === "account" && !sourceAccount) {
        showAlert("Select Wallet", "Please choose a source wallet.");
        return;
      }

      depositToVault({
        vaultId: selectedVaultId,
        amount,
        sourceAccount,
        note,
      });

      setDepositModalVisible(false);
      loadVaultState();
      onVaultDataChanged?.();
    } catch (err) {
      showAlert("Deposit Error", err.message);
    }
  };

  const handleConfirmWithdraw = () => {
    try {
      const targetAccount = accounts.find((a) => a.id === selectedAccountId);
      if (!targetAccount) {
        showAlert("Select Wallet", "Please choose a destination wallet.");
        return;
      }

      transferFromVaultToAccount({
        vaultId: selectedVaultId,
        targetAccount,
        amount,
        note,
      });

      setWithdrawModalVisible(false);
      loadVaultState();
      onVaultDataChanged?.();
    } catch (err) {
      showAlert("Transfer Error", err.message);
    }
  };

  const handleSaveVaultForm = () => {
    if (!vaultNameInput.trim()) {
      showAlert("Name Required", "Please enter a vault name.");
      return;
    }
    const parsedTarget = parseFloat(vaultTargetInput) || 0;
    if (editingVault) {
      updateVault(editingVault.id, vaultNameInput, parsedTarget);
    } else {
      createVault(vaultNameInput, parsedTarget);
    }
    setVaultFormModalVisible(false);
    loadVaultState();
  };

  const formatMoney = (val) => {
    if (hideBalances) return "₱ ••••••";
    return `₱${Number(val || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const incomeColor = theme.income || "#10B981";
  const expenseColor = theme.expense || "#EF4444";

  return (
    <Animated.View
      {...edgeSwipeResponder.panHandlers}
      style={[
        styles.container,
        {
          backgroundColor: theme.bg,
          transform: [{ translateX: swipeX }],
        },
      ]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Clean Header — matches DashboardScreen */}
        <View style={styles.appHeader}>
          <View>
            <Text style={[styles.appName, { color: theme.text }]}>
              Savings Vault
            </Text>
            <Text style={[styles.appSubtitle, { color: theme.subText }]}>
              Private Reserve
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.lockBtn,
              {
                backgroundColor: isLockedVisual ? theme.primary : theme.cardBg,
                borderColor: isLockedVisual ? theme.primary : theme.border,
              },
            ]}
            onPress={handleLockVault}
            activeOpacity={0.8}
          >
            <Ionicons
              name={isLockedVisual ? "lock-closed" : "lock-open-outline"}
              size={15}
              color={isLockedVisual ? "#FFFFFF" : theme.primary}
            />
            <Text
              style={[
                styles.lockBtnText,
                { color: isLockedVisual ? "#FFFFFF" : theme.text },
              ]}
            >
              {isLockedVisual ? "Locked" : "Lock"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Sleek Private Reserve Card */}
        <View
          style={[
            styles.summaryCard,
            {
              backgroundColor: theme.cardBg,
              borderColor: theme.border,
              borderLeftColor: theme.primary,
            },
          ]}
        >
          {/* Subtle Watermark */}
          <Ionicons
            name="shield-checkmark"
            size={84}
            color={theme.primary}
            style={styles.cardWatermark}
          />

          <View style={styles.summaryHeaderRow}>
            <View style={styles.labelGroup}>
              <Text style={[styles.summaryLabel, { color: theme.subText }]}>
                Protected Balance
              </Text>
              <View
                style={[
                  styles.statusTag,
                  { backgroundColor: theme.bg, borderColor: theme.border },
                ]}
              >
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor: includeInNet
                        ? theme.primary
                        : incomeColor,
                    },
                  ]}
                />
                <Text style={[styles.statusTagText, { color: theme.subText }]}>
                  {includeInNet ? "In Net Balance" : "Private Only"}
                </Text>
              </View>
            </View>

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

          <View style={styles.balanceActionRow}>
            <Text
              style={[styles.summaryAmount, { color: theme.text }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatMoney(totalVaultBalance)}
            </Text>

            <View style={styles.inlineActions}>
              <TouchableOpacity
                style={[
                  styles.compactPrimaryBtn,
                  { backgroundColor: theme.primary },
                ]}
                onPress={() => openDepositModal()}
                activeOpacity={0.85}
              >
                <Ionicons name="add" size={15} color="#FFFFFF" />
                <Text style={styles.compactPrimaryText}>Deposit</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.compactSecondaryBtn,
                  { backgroundColor: theme.bg, borderColor: theme.border },
                ]}
                onPress={() => openWithdrawModal()}
                activeOpacity={0.85}
              >
                <Ionicons
                  name="arrow-up-outline"
                  size={13}
                  color={theme.text}
                />
                <Text
                  style={[styles.compactSecondaryText, { color: theme.text }]}
                >
                  Transfer
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View
            style={[styles.slimToggleRow, { borderTopColor: theme.border }]}
          >
            <Text style={[styles.slimToggleText, { color: theme.subText }]}>
              Include in Dashboard Net Balance
            </Text>
            <Switch
              value={includeInNet}
              onValueChange={handleToggleIncludeInNet}
              trackColor={{ false: theme.border, true: theme.primary }}
              thumbColor="#FFFFFF"
              style={{ transform: [{ scaleX: 0.82 }, { scaleY: 0.82 }] }}
            />
          </View>
        </View>

        {/* Vaults Section */}
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Vaults
          </Text>
          <TouchableOpacity
            style={[
              styles.smallAddBtn,
              { backgroundColor: theme.cardBg, borderColor: theme.primary },
            ]}
            onPress={openCreateVaultModal}
            activeOpacity={0.8}
          >
            <Ionicons name="add" size={15} color={theme.primary} />
            <Text style={[styles.smallAddText, { color: theme.primary }]}>
              New Vault
            </Text>
          </TouchableOpacity>
        </View>

        {vaults.map((v) => {
          const bal = Number(v.balance) || 0;
          const target = Number(v.target_amount) || 0;
          const progress = target > 0 ? Math.min(1, bal / target) : 0;

          return (
            <View
              key={v.id}
              style={[
                styles.vaultCard,
                { backgroundColor: theme.cardBg, borderColor: theme.border },
              ]}
            >
              <View style={styles.vaultCardTop}>
                <View
                  style={[
                    styles.vaultIconBox,
                    { backgroundColor: theme.bg, borderColor: theme.border },
                  ]}
                >
                  <Ionicons
                    name={v.icon || "shield-checkmark-outline"}
                    size={17}
                    color={theme.primary}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={[styles.vaultName, { color: theme.text }]}>
                    {v.name}
                  </Text>
                  {target > 0 && (
                    <Text
                      style={[styles.vaultTarget, { color: theme.subText }]}
                    >
                      {Math.round(progress * 100)}% of ₱
                      {target.toLocaleString("en-US")}
                    </Text>
                  )}
                </View>

                <Text style={[styles.vaultBalance, { color: theme.text }]}>
                  {formatMoney(bal)}
                </Text>

                <TouchableOpacity
                  onPress={() => {
                    setActiveVaultForMenu(v);
                    setVaultMenuVisible(true);
                  }}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons
                    name="ellipsis-vertical"
                    size={15}
                    color={theme.subText}
                  />
                </TouchableOpacity>
              </View>

              {target > 0 && (
                <View
                  style={[
                    styles.progressTrack,
                    { backgroundColor: theme.border },
                  ]}
                >
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${progress * 100}%`,
                        backgroundColor:
                          progress >= 1 ? incomeColor : theme.primary,
                      },
                    ]}
                  />
                </View>
              )}

              <View
                style={[
                  styles.vaultCardFooter,
                  { borderTopColor: theme.border },
                ]}
              >
                <TouchableOpacity
                  onPress={() => openDepositModal(v.id)}
                  style={styles.cardLinkBtn}
                >
                  <Ionicons name="add" size={14} color={theme.primary} />
                  <Text style={[styles.cardLinkText, { color: theme.primary }]}>
                    Deposit
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => openWithdrawModal(v.id)}
                  style={styles.cardLinkBtn}
                >
                  <Ionicons
                    name="arrow-up-outline"
                    size={13}
                    color={theme.subText}
                  />
                  <Text style={[styles.cardLinkText, { color: theme.subText }]}>
                    Move to Wallet
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}

        {/* Recent Vault Activity */}
        <Text
          style={[
            styles.sectionTitle,
            { color: theme.text, marginTop: 14, marginBottom: 10 },
          ]}
        >
          Activity
        </Text>

        {transactions.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.cardBg, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.emptyText, { color: theme.subText }]}>
              No vault activity yet
            </Text>
          </View>
        ) : (
          transactions.map((tx) => {
            const isOut = tx.type === "vault_out";
            const sourceLabel =
              tx.type === "vault_deposit"
                ? "Direct Cash"
                : isOut
                ? `To ${tx.account_name || "Wallet"}`
                : `From ${tx.account_name || "Wallet"}`;

            return (
              <View
                key={tx.id}
                style={[
                  styles.txRow,
                  { backgroundColor: theme.cardBg, borderColor: theme.border },
                ]}
              >
                <View
                  style={[
                    styles.txIcon,
                    { backgroundColor: theme.bg, borderColor: theme.border },
                  ]}
                >
                  <Ionicons
                    name={isOut ? "arrow-up-outline" : "arrow-down-outline"}
                    size={15}
                    color={isOut ? expenseColor : incomeColor}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.txTitle, { color: theme.text }]}
                    numberOfLines={1}
                  >
                    {tx.note || tx.vault_name}
                  </Text>
                  <Text style={[styles.txMeta, { color: theme.subText }]}>
                    {tx.vault_name} · {sourceLabel}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.txAmount,
                    { color: isOut ? expenseColor : incomeColor },
                  ]}
                >
                  {hideBalances
                    ? "••••"
                    : `${isOut ? "-" : "+"}₱${Number(tx.amount).toLocaleString(
                        "en-US",
                        { minimumFractionDigits: 2 }
                      )}`}
                </Text>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* DEPOSIT MODAL */}
      <Modal visible={depositModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: theme.cardBg, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              Deposit to Vault
            </Text>

            <View style={styles.modeSwitchRow}>
              <TouchableOpacity
                style={[
                  styles.modeBtn,
                  { backgroundColor: theme.bg, borderColor: theme.border },
                  depositMode === "cash" && {
                    backgroundColor: theme.primary,
                    borderColor: theme.primary,
                  },
                ]}
                onPress={() => setDepositMode("cash")}
              >
                <Text
                  style={[
                    styles.modeBtnText,
                    { color: theme.subText },
                    depositMode === "cash" && styles.modeBtnTextActive,
                  ]}
                >
                  Direct Cash
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modeBtn,
                  { backgroundColor: theme.bg, borderColor: theme.border },
                  depositMode === "account" && {
                    backgroundColor: theme.primary,
                    borderColor: theme.primary,
                  },
                ]}
                onPress={() => setDepositMode("account")}
              >
                <Text
                  style={[
                    styles.modeBtnText,
                    { color: theme.subText },
                    depositMode === "account" && styles.modeBtnTextActive,
                  ]}
                >
                  From Wallet
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.inputLabel, { color: theme.subText }]}>
              Vault
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginBottom: 12 }}
            >
              {vaults.map((v) => {
                const active = selectedVaultId === v.id;
                return (
                  <TouchableOpacity
                    key={v.id}
                    style={[
                      styles.chip,
                      { backgroundColor: theme.bg, borderColor: theme.border },
                      active && {
                        backgroundColor: theme.primary,
                        borderColor: theme.primary,
                      },
                    ]}
                    onPress={() => setSelectedVaultId(v.id)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: theme.text },
                        active && styles.chipTextActive,
                      ]}
                    >
                      {v.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {depositMode === "account" && (
              <>
                <Text style={[styles.inputLabel, { color: theme.subText }]}>
                  Source Wallet
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginBottom: 12 }}
                >
                  {accounts.map((acc) => {
                    const active = selectedAccountId === acc.id;
                    return (
                      <TouchableOpacity
                        key={acc.id}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: theme.bg,
                            borderColor: theme.border,
                          },
                          active && {
                            backgroundColor: theme.primary,
                            borderColor: theme.primary,
                          },
                        ]}
                        onPress={() => setSelectedAccountId(acc.id)}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            { color: theme.text },
                            active && styles.chipTextActive,
                          ]}
                        >
                          {acc.name} (₱
                          {Number(acc.balance).toLocaleString("en-US")})
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </>
            )}

            <Text style={[styles.inputLabel, { color: theme.subText }]}>
              Amount (₱)
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.bg,
                  color: theme.text,
                  borderColor: theme.border,
                },
              ]}
              placeholder="0.00"
              placeholderTextColor={theme.subText}
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />

            <Text style={[styles.inputLabel, { color: theme.subText }]}>
              Note (Optional)
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.bg,
                  color: theme.text,
                  borderColor: theme.border,
                },
              ]}
              placeholder="e.g. Spare cash, Bonus..."
              placeholderTextColor={theme.subText}
              value={note}
              onChangeText={setNote}
            />

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[
                  styles.cancelBtn,
                  { backgroundColor: theme.bg, borderColor: theme.border },
                ]}
                onPress={() => setDepositModalVisible(false)}
              >
                <Text style={[styles.cancelBtnText, { color: theme.subText }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmBtn, { backgroundColor: theme.primary }]}
                onPress={handleConfirmDeposit}
              >
                <Text style={styles.confirmBtnText}>Deposit</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* TRANSFER OUT MODAL */}
      <Modal visible={withdrawModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: theme.cardBg, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              Move to Wallet
            </Text>

            <Text style={[styles.inputLabel, { color: theme.subText }]}>
              From Vault
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginBottom: 12 }}
            >
              {vaults.map((v) => {
                const active = selectedVaultId === v.id;
                return (
                  <TouchableOpacity
                    key={v.id}
                    style={[
                      styles.chip,
                      { backgroundColor: theme.bg, borderColor: theme.border },
                      active && {
                        backgroundColor: theme.primary,
                        borderColor: theme.primary,
                      },
                    ]}
                    onPress={() => setSelectedVaultId(v.id)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: theme.text },
                        active && styles.chipTextActive,
                      ]}
                    >
                      {v.name} (₱{Number(v.balance).toLocaleString("en-US")})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={[styles.inputLabel, { color: theme.subText }]}>
              To Wallet
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginBottom: 12 }}
            >
              {accounts.map((acc) => {
                const active = selectedAccountId === acc.id;
                return (
                  <TouchableOpacity
                    key={acc.id}
                    style={[
                      styles.chip,
                      { backgroundColor: theme.bg, borderColor: theme.border },
                      active && {
                        backgroundColor: theme.primary,
                        borderColor: theme.primary,
                      },
                    ]}
                    onPress={() => setSelectedAccountId(acc.id)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: theme.text },
                        active && styles.chipTextActive,
                      ]}
                    >
                      {acc.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={[styles.inputLabel, { color: theme.subText }]}>
              Amount (₱)
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.bg,
                  color: theme.text,
                  borderColor: theme.border,
                },
              ]}
              placeholder="0.00"
              placeholderTextColor={theme.subText}
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />

            <Text style={[styles.inputLabel, { color: theme.subText }]}>
              Note (Optional)
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.bg,
                  color: theme.text,
                  borderColor: theme.border,
                },
              ]}
              placeholder="e.g. Bills, Purchase..."
              placeholderTextColor={theme.subText}
              value={note}
              onChangeText={setNote}
            />

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[
                  styles.cancelBtn,
                  { backgroundColor: theme.bg, borderColor: theme.border },
                ]}
                onPress={() => setWithdrawModalVisible(false)}
              >
                <Text style={[styles.cancelBtnText, { color: theme.subText }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmBtn, { backgroundColor: theme.primary }]}
                onPress={handleConfirmWithdraw}
              >
                <Text style={styles.confirmBtnText}>Transfer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* CREATE / EDIT VAULT MODAL */}
      <Modal visible={vaultFormModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: theme.cardBg, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              {editingVault ? "Edit Vault" : "New Vault"}
            </Text>

            <Text style={[styles.inputLabel, { color: theme.subText }]}>
              Name
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.bg,
                  color: theme.text,
                  borderColor: theme.border,
                },
              ]}
              placeholder="e.g. Emergency Fund"
              placeholderTextColor={theme.subText}
              value={vaultNameInput}
              onChangeText={setVaultNameInput}
            />

            <Text style={[styles.inputLabel, { color: theme.subText }]}>
              Target Goal (Optional)
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.bg,
                  color: theme.text,
                  borderColor: theme.border,
                },
              ]}
              placeholder="0.00"
              placeholderTextColor={theme.subText}
              keyboardType="numeric"
              value={vaultTargetInput}
              onChangeText={setVaultTargetInput}
            />

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[
                  styles.cancelBtn,
                  { backgroundColor: theme.bg, borderColor: theme.border },
                ]}
                onPress={() => setVaultFormModalVisible(false)}
              >
                <Text style={[styles.cancelBtnText, { color: theme.subText }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmBtn, { backgroundColor: theme.primary }]}
                onPress={handleSaveVaultForm}
              >
                <Text style={styles.confirmBtnText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* VAULT ACTION SHEET */}
      <Modal visible={vaultMenuVisible} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setVaultMenuVisible(false)}
        >
          <View
            style={[
              styles.sheetContent,
              { backgroundColor: theme.cardBg, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.sheetTitle, { color: theme.text }]}>
              {activeVaultForMenu?.name}
            </Text>
            <Text style={[styles.sheetSubtitle, { color: theme.subText }]}>
              {formatMoney(activeVaultForMenu?.balance)}
            </Text>

            <View style={styles.sheetActionList}>
              <TouchableOpacity
                style={[
                  styles.sheetActionItem,
                  { backgroundColor: theme.bg, borderColor: theme.border },
                ]}
                onPress={() => openEditVaultModal(activeVaultForMenu)}
              >
                <Ionicons
                  name="create-outline"
                  size={17}
                  color={theme.primary}
                />
                <Text style={[styles.sheetActionText, { color: theme.text }]}>
                  Edit Vault
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.sheetActionItem,
                  { backgroundColor: theme.bg, borderColor: theme.border },
                ]}
                onPress={() => handleDeleteVault(activeVaultForMenu)}
              >
                <Ionicons
                  name="trash-outline"
                  size={17}
                  color={expenseColor}
                />
                <Text
                  style={[styles.sheetActionText, { color: expenseColor }]}
                >
                  Delete Vault
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* IN-APP ALERT */}
      <Modal visible={customAlert.visible} transparent animationType="fade">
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
                      flex: 1,
                      backgroundColor: theme.bg,
                      borderWidth: 1,
                      borderColor: theme.border,
                    },
                  ]}
                  onPress={() =>
                    setCustomAlert({ ...customAlert, visible: false })
                  }
                >
                  <Text
                    style={[styles.alertBtnText, { color: theme.subText }]}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[
                  styles.alertBtn,
                  { flex: 1, backgroundColor: theme.primary },
                ]}
                onPress={() => {
                  const action = customAlert.onConfirm;
                  setCustomAlert({ ...customAlert, visible: false });
                  if (action) action();
                }}
              >
                <Text style={styles.alertBtnText}>
                  {customAlert.isConfirm ? "Confirm" : "OK"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 14,
    paddingTop: 45,
    paddingBottom: 90,
  },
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
  lockBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
  },
  lockBtnText: {
    fontSize: 12,
    fontWeight: "600",
  },
  summaryCard: {
    padding: 18,
    borderRadius: 12,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
  },
  cardWatermark: {
    position: "absolute",
    right: -12,
    bottom: -14,
    opacity: 0.06,
  },
  summaryHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  labelGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  summaryLabel: {
    fontSize: 11,
    textTransform: "uppercase",
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  statusTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusTagText: {
    fontSize: 9.5,
    fontWeight: "600",
  },
  balanceActionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  summaryAmount: {
    flex: 1,
    fontSize: 25,
    fontWeight: "700",
  },
  inlineActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  compactPrimaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 7,
  },
  compactPrimaryText: {
    color: "#FFFFFF",
    fontSize: 11.5,
    fontWeight: "700",
  },
  compactSecondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 6.5,
    borderRadius: 7,
    borderWidth: 1,
  },
  compactSecondaryText: {
    fontSize: 11.5,
    fontWeight: "600",
  },
  slimToggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 8,
    borderTopWidth: 1,
  },
  slimToggleText: {
    fontSize: 11.5,
    fontWeight: "600",
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  smallAddBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  smallAddText: {
    fontSize: 11,
    fontWeight: "600",
    marginLeft: 3,
  },
  vaultCard: {
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  vaultCardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  vaultIconBox: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  vaultName: {
    fontSize: 14,
    fontWeight: "700",
  },
  vaultTarget: {
    fontSize: 11,
    marginTop: 1,
  },
  vaultBalance: {
    fontSize: 15,
    fontWeight: "700",
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    marginTop: 10,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 2,
  },
  vaultCardFooter: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 16,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  cardLinkBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  cardLinkText: {
    fontSize: 11.5,
    fontWeight: "600",
  },
  emptyCard: {
    padding: 18,
    borderRadius: 10,
    alignItems: "center",
    borderWidth: 1,
  },
  emptyText: {
    fontSize: 12,
  },
  txRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
  },
  txIcon: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  txTitle: {
    fontSize: 13,
    fontWeight: "600",
  },
  txMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  txAmount: {
    fontSize: 13.5,
    fontWeight: "700",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 350,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 14,
  },
  modeSwitchRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: "center",
  },
  modeBtnText: {
    fontSize: 11.5,
    fontWeight: "600",
  },
  modeBtnTextActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: "600",
    marginBottom: 6,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    marginRight: 6,
  },
  chipText: {
    fontSize: 11,
    fontWeight: "600",
  },
  chipTextActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  input: {
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 40,
    borderWidth: 1,
    marginBottom: 12,
    fontSize: 13,
  },
  modalFooter: {
    flexDirection: "row",
    gap: 10,
    marginTop: 6,
  },
  cancelBtn: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: "600",
  },
  confirmBtn: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  confirmBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  sheetContent: {
    width: "100%",
    maxWidth: 320,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: "700",
  },
  sheetSubtitle: {
    fontSize: 12,
    marginBottom: 16,
  },
  sheetActionList: {
    gap: 8,
  },
  sheetActionItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    gap: 10,
  },
  sheetActionText: {
    fontSize: 13.5,
    fontWeight: "600",
  },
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
});