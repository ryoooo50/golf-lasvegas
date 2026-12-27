import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { AuthScreen } from '../../src/screens/AuthScreen';
import { ScoreInputScreen } from '../../src/screens/ScoreInputScreen';
import { StartScreen } from '../../src/screens/StartScreen';
import { useAuthStore } from '../../src/store/authStore';
import { useGameStore } from '../../src/store/gameStore';
import { useSharedRoundsStore } from '../../src/store/sharedRoundsStore';

export default function HomeScreen() {
  const { user, isGuest, isLoading, initialize } = useAuthStore();
  const gameStatus = useGameStore((state) => state.gameStatus);
  const loadCloudRounds = useGameStore((state) => state.loadCloudRounds);
  const claimLegacyLocalData = useGameStore((state) => state.claimLegacyLocalData);

  // React.StrictMode 対策: 一度だけ initialize() を呼ぶ
  const initialized = useRef(false);
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    initialize();
  }, [initialize]);

  useEffect(() => {
    if (!user || isGuest) return;
    claimLegacyLocalData(user.id);
    void useSharedRoundsStore.getState().loadSharedRounds(user.id);
  }, [user, isGuest, claimLegacyLocalData]);

  // ログイン時と開始画面に戻るたびに、他の端末での変更を反映する
  const isMenu = gameStatus === 'menu';
  useEffect(() => {
    if (user && !isGuest) void loadCloudRounds();
  }, [user, isGuest, isMenu, loadCloudRounds]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
      </View>
    );
  }

  if (!user && !isGuest) {
    return <AuthScreen />;
  }

  if (gameStatus === 'menu') {
    return <StartScreen />;
  }

  return <ScoreInputScreen />;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
