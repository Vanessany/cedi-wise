import React from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity, Dimensions } from 'react-native';
import { useToast } from '../context/ToastContext';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

export const Toast: React.FC = () => {
  const { toasts, hideToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <View style={styles.container}>
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onHide={() => hideToast(toast.id)} />
      ))}
    </View>
  );
};

const ToastItem: React.FC<{ toast: any; onHide: () => void }> = ({ toast, onHide }) => {
  const opacity = React.useRef(new Animated.Value(0)).current;
  const translateY = React.useRef(new Animated.Value(20)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const getIcon = () => {
    switch (toast.type) {
      case 'success': return 'checkmark-circle';
      case 'error': return 'close-circle';
      case 'warning': return 'warning';
      case 'info': return 'information-circle';
      default: return 'information-circle';
    }
  };

  const getBackgroundColor = () => {
    switch (toast.type) {
      case 'success': return '#2E7D32'; // Darker green
      case 'error': return '#C62828';   // Darker red
      case 'warning': return '#F9A825';  // Yellow/Orange
      case 'info': return '#1565C0';     // Blue
      default: return '#333';
    }
  };

  return (
    <Animated.View style={[
      styles.toast, 
      { 
        opacity, 
        transform: [{ translateY }], 
        backgroundColor: getBackgroundColor() 
      }
    ]}>
      <Ionicons name={getIcon() as any} size={24} color="#FFF" style={styles.icon} />
      <Text style={styles.message}>{toast.message}</Text>
      <TouchableOpacity onPress={onHide} style={styles.closeButton}>
        <Ionicons name="close" size={20} color="#FFF" />
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 100, // Above tab bar
    width: '100%',
    zIndex: 9999,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    width: width - 40,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
  icon: {
    marginRight: 12,
  },
  message: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  },
  closeButton: {
    marginLeft: 12,
  },
});
