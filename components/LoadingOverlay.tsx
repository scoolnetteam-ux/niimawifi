// components/LoadingOverlay.tsx
import { BlurView } from 'expo-blur';
import { ActivityIndicator, Modal, StyleSheet, Text, View } from 'react-native';

type Props = {
  visible: boolean;
};

export default function LoadingOverlay({ visible }: Props) {
  return (
    <Modal transparent animationType="fade" visible={visible} statusBarTranslucent>
      <BlurView intensity={70} tint="dark" style={StyleSheet.absoluteFill}>
        <View style={styles.container}>
          <ActivityIndicator size="large" color="#02c2fe" />
          <Text style={styles.text}>Chargement...</Text>
        </View>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  text: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
});
