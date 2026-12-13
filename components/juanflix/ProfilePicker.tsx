import { Ionicons } from "@expo/vector-icons";
import { useAtom, useAtomValue } from "jotai";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useMMKVString } from "react-native-mmkv";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/Button";
import { Input } from "@/components/common/Input";
import { Image } from "@/components/common/ServerImage";
import { Text } from "@/components/common/Text";
import { PasswordEntryModal } from "@/components/PasswordEntryModal";
import { PINEntryModal } from "@/components/PINEntryModal";
import { PROFILE_COLORS } from "@/constants/JuanFlix";
import { useNetworkAwareQueryClient } from "@/hooks/useNetworkAwareQueryClient";
import { apiAtom, useJellyfin, userAtom } from "@/providers/JellyfinProvider";
import { profilePickerOpenAtom } from "@/utils/atoms/profilePicker";
import { getUserImageUrl } from "@/utils/jellyfin/image/getUserImageUrl";
import type {
  SavedServer,
  SavedServerAccount,
} from "@/utils/secureCredentials";

const TILE_SIZE = 104;
const TILE_RADIUS = 8;

// Once per app process: switching profile remounts nothing that should ask
// again, and a cold start is when Netflix asks.
let askedThisLaunch = false;

const accountsOf = (servers: SavedServer[], address?: string) =>
  servers.find((s) => s.address === address)?.accounts ?? [];

/**
 * Netflix's "Who's watching?": the accounts saved on this device for the
 * JuanFlix server, as big tiles. Drawn over the tabs rather than in a Modal,
 * so the PIN and password sheets (bottom sheet portals) show above it.
 */
export const ProfilePicker: React.FC = () => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useAtom(profilePickerOpenAtom);
  const api = useAtomValue(apiAtom);
  const user = useAtomValue(userAtom);
  const queryClient = useNetworkAwareQueryClient();
  const {
    loginWithSavedCredential,
    loginWithPassword,
    login,
    saveCurrentAccount,
  } = useJellyfin();
  const [previousServers] = useMMKVString("previousServers");

  const serverAddress = api?.basePath;
  const accounts = useMemo(() => {
    try {
      return accountsOf(
        JSON.parse(previousServers || "[]") as SavedServer[],
        serverAddress,
      );
    } catch {
      return [];
    }
  }, [previousServers, serverAddress]);

  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [pinAccount, setPinAccount] = useState<SavedServerAccount | null>(null);
  const [passwordAccount, setPasswordAccount] =
    useState<SavedServerAccount | null>(null);
  const [adding, setAdding] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [addingBusy, setAddingBusy] = useState(false);

  // Asked at launch only when there is someone to choose between.
  useEffect(() => {
    if (askedThisLaunch || !serverAddress || !user?.Id) return;
    askedThisLaunch = true;
    if (accounts.length >= 2) setOpen(true);
  }, [serverAddress, user?.Id, accounts.length, setOpen]);

  const close = useCallback(() => {
    setOpen(false);
    setAdding(false);
    setNewUsername("");
    setNewPassword("");
  }, [setOpen]);

  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (adding) {
        setAdding(false);
        return true;
      }
      close();
      return true;
    });
    return () => sub.remove();
  }, [open, adding, close]);

  const reportFailure = useCallback(
    (error: unknown) => {
      const message =
        error instanceof Error ? error.message : t("server.session_expired");
      Alert.alert(t("login.connection_failed"), message);
    },
    [t],
  );

  const switchTo = useCallback(
    async (account: SavedServerAccount) => {
      if (!serverAddress) return;
      if (account.userId === user?.Id) {
        close();
        return;
      }
      if (account.securityType === "pin") {
        setPinAccount(account);
        return;
      }
      if (account.securityType === "password") {
        setPasswordAccount(account);
        return;
      }
      setBusyUserId(account.userId);
      try {
        await loginWithSavedCredential(serverAddress, account.userId);
        close();
      } catch (error) {
        reportFailure(error);
      } finally {
        setBusyUserId(null);
      }
    },
    [serverAddress, user?.Id, close, loginWithSavedCredential, reportFailure],
  );

  const addProfile = useCallback(async () => {
    if (!serverAddress || !newUsername.trim()) return;
    setAddingBusy(true);
    try {
      // The profile being left must stay on the list to come back to it.
      if (user?.Id && !accounts.some((a) => a.userId === user.Id)) {
        await saveCurrentAccount({ securityType: "none" });
      }
      await login(newUsername.trim(), newPassword, undefined, {
        saveAccount: true,
        securityType: "none",
      });
      await queryClient.invalidateQueries();
      close();
    } catch {
      Alert.alert(t("juanflix.add_profile"), t("juanflix.add_profile_failed"));
    } finally {
      setAddingBusy(false);
    }
  }, [
    serverAddress,
    newUsername,
    newPassword,
    user?.Id,
    accounts,
    saveCurrentAccount,
    login,
    queryClient,
    close,
    t,
  ]);

  if (!open) return null;

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        styles.backdrop,
        { paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <View className='flex flex-row items-center justify-between px-4 py-3'>
        <Image
          source={require("@/assets/images/icon-ios-plain.png")}
          style={{ width: 44, height: 44 }}
        />
        <Pressable
          onPress={close}
          accessibilityRole='button'
          accessibilityLabel={t("juanflix.close")}
          hitSlop={12}
        >
          <Ionicons name='close' size={28} color='white' />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps='handled'
      >
        <Text className='text-2xl font-bold text-center mb-8'>
          {adding ? t("juanflix.add_profile") : t("juanflix.who_is_watching")}
        </Text>

        {adding ? (
          <View className='w-full px-8 gap-y-3'>
            <Input
              placeholder={t("juanflix.username")}
              value={newUsername}
              onChangeText={setNewUsername}
              autoCapitalize='none'
              autoCorrect={false}
            />
            <Input
              placeholder={t("juanflix.password")}
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              autoCapitalize='none'
              onSubmitEditing={addProfile}
            />
            <Button
              color='red'
              loading={addingBusy}
              disabled={addingBusy || !newUsername.trim()}
              onPress={addProfile}
            >
              {t("juanflix.sign_in")}
            </Button>
          </View>
        ) : (
          <View style={styles.grid}>
            {accounts.map((account, index) => {
              const imageUrl = serverAddress
                ? getUserImageUrl({
                    serverAddress,
                    userId: account.userId,
                    primaryImageTag: account.primaryImageTag,
                    width: TILE_SIZE,
                  })
                : null;
              const isCurrent = account.userId === user?.Id;
              return (
                <Pressable
                  key={account.userId}
                  onPress={() => switchTo(account)}
                  disabled={busyUserId !== null}
                  accessibilityRole='button'
                  accessibilityLabel={account.username}
                  style={styles.tileWrap}
                >
                  <View
                    style={[
                      styles.tile,
                      {
                        backgroundColor:
                          PROFILE_COLORS[index % PROFILE_COLORS.length],
                        borderColor: isCurrent ? "white" : "transparent",
                      },
                    ]}
                  >
                    {imageUrl ? (
                      <Image
                        source={{ uri: imageUrl }}
                        style={StyleSheet.absoluteFill}
                      />
                    ) : (
                      <Text style={styles.initial}>
                        {account.username.charAt(0).toUpperCase()}
                      </Text>
                    )}
                    {busyUserId === account.userId && (
                      <View style={[StyleSheet.absoluteFill, styles.busy]}>
                        <ActivityIndicator color='white' />
                      </View>
                    )}
                  </View>
                  <Text
                    numberOfLines={1}
                    className={isCurrent ? "font-bold" : "text-neutral-300"}
                  >
                    {account.username}
                  </Text>
                </Pressable>
              );
            })}

            <Pressable
              onPress={() => setAdding(true)}
              accessibilityRole='button'
              accessibilityLabel={t("juanflix.add_profile")}
              style={styles.tileWrap}
            >
              <View style={[styles.tile, styles.addTile]}>
                <Ionicons name='add' size={48} color='#B3B3B3' />
              </View>
              <Text className='text-neutral-300' numberOfLines={1}>
                {t("juanflix.add_profile")}
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      <PINEntryModal
        visible={pinAccount !== null}
        onClose={() => setPinAccount(null)}
        onSuccess={async () => {
          const account = pinAccount;
          setPinAccount(null);
          if (!account || !serverAddress) return;
          try {
            await loginWithSavedCredential(serverAddress, account.userId);
            close();
          } catch (error) {
            reportFailure(error);
          }
        }}
        serverUrl={serverAddress || ""}
        userId={pinAccount?.userId || ""}
        username={pinAccount?.username || ""}
      />
      <PasswordEntryModal
        visible={passwordAccount !== null}
        onClose={() => setPasswordAccount(null)}
        onSubmit={async (password) => {
          if (!passwordAccount || !serverAddress) return;
          await loginWithPassword(
            serverAddress,
            passwordAccount.username,
            password,
          );
          setPasswordAccount(null);
          close();
        }}
        username={passwordAccount?.username || ""}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: "#000000",
    zIndex: 1000,
    elevation: 1000,
  },
  content: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 24,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 24,
    paddingHorizontal: 24,
  },
  tileWrap: {
    width: TILE_SIZE,
    alignItems: "center",
    gap: 8,
  },
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: TILE_RADIUS,
    borderWidth: 3,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  addTile: {
    backgroundColor: "transparent",
    borderColor: "#4D4D4D",
    borderWidth: 2,
  },
  initial: {
    color: "white",
    fontSize: 44,
    fontWeight: "800",
    lineHeight: 52,
  },
  busy: {
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
});
