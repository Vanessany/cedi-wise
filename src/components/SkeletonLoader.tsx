import React from 'react';
import { View, StyleSheet, Animated, DimensionValue, Easing } from 'react-native';
import { useTheme } from '../context/ThemeContext';

interface SkeletonProps {
  variant?: 'card' | 'list' | 'chart' | 'text' | 'circle' | 'hero';
  count?: number;
  width?: DimensionValue;
  height?: DimensionValue;
  borderRadius?: number;
  style?: any;
}

export const SkeletonLoader: React.FC<SkeletonProps> = ({
  variant = 'text',
  count = 1,
  width,
  height,
  borderRadius,
  style,
}) => {
  const { colors, isDark } = useTheme();
  const animatedValue = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    const startShimmer = () => {
      animatedValue.setValue(0);
      Animated.loop(
        Animated.timing(animatedValue, {
          toValue: 1,
          duration: 1500,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
    };
    startShimmer();
  }, []);

  const translateX = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [-400, 400], // Use a large enough range for shimmer
  });

  const baseColor = isDark ? '#333' : '#E1E9EE';
  const highlightColor = isDark ? '#444' : '#F2F8FC';

  const renderSkeleton = (key: number) => {
    let defaultHeight: DimensionValue = 20;
    let defaultWidth: DimensionValue = '100%';
    let defaultRadius = 4;

    switch (variant) {
      case 'card':
        defaultHeight = 120;
        defaultRadius = 12;
        break;
      case 'list':
        defaultHeight = 60;
        defaultRadius = 8;
        break;
      case 'chart':
        defaultHeight = 200;
        defaultRadius = 12;
        break;
      case 'circle':
        defaultHeight = 50;
        defaultWidth = 50;
        defaultRadius = 25;
        break;
      case 'hero':
        defaultHeight = 180;
        defaultRadius = 16;
        break;
      case 'text':
        defaultHeight = 16;
        defaultRadius = 4;
        break;
    }

    return (
      <View
        key={key}
        style={[
          styles.skeleton,
          {
            width: width || defaultWidth,
            height: height || defaultHeight,
            borderRadius: borderRadius || defaultRadius,
            backgroundColor: baseColor,
            overflow: 'hidden',
          },
          style,
          variant === 'list' && { marginBottom: 12 },
        ]}
      >
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              transform: [{ translateX }],
            },
          ]}
        >
          <View style={[styles.shimmer, { backgroundColor: highlightColor }]} />
        </Animated.View>
      </View>
    );
  };

  return (
    <View style={style}>
      {Array.from({ length: count }).map((_, i) => renderSkeleton(i))}
    </View>
  );
};

const styles = StyleSheet.create({
  skeleton: {
    position: 'relative',
  },
  shimmer: {
    width: '100%',
    height: '100%',
    opacity: 0.5,
  },
});
