import React, { useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Dimensions,
  Image,
} from 'react-native';
import { useSelector } from 'react-redux';
import { selectGlobalLoading, userTheme } from '@store/slices/themeSlice';
import theme from '../theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');


const Loader: React.FC = () => {
  const isLoading = useSelector(selectGlobalLoading);
  const selectedTheme = useSelector(userTheme)
  // Animations for 4 dots
  const dotAnimations = [
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
  ];

  // const DOT_COLORS = ['#e15b64', '#f8b26a', '#abbd81', '#81a3bd'];
  const DOT_COLORS = [theme.colors.primary, selectedTheme.primary, theme.colors.secondary, selectedTheme.hover];
  // Animation for Logo Pulse
  const logoScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isLoading) {
      // Dots sequential animation
      const animateDots = () => {
        const animations = dotAnimations.map((anim, index) => {
          return Animated.sequence([
            Animated.delay(index * 150),
            Animated.timing(anim, {
              toValue: 1,
              duration: 400,
              useNativeDriver: true,
            }),
            Animated.timing(anim, {
              toValue: 0,
              duration: 400,
              useNativeDriver: true,
            }),
          ]);
        });

        Animated.loop(
          Animated.parallel(animations)
        ).start();
      };

      // Logo pulse animation
      const animateLogo = () => {
        Animated.loop(
          Animated.sequence([
            Animated.timing(logoScale, {
              toValue: 1.05,
              duration: 1000,
              useNativeDriver: true,
            }),
            Animated.timing(logoScale, {
              toValue: 1,
              duration: 1000,
              useNativeDriver: true,
            }),
          ])
        ).start();
      };

      animateDots();
      animateLogo();
    } else {
      // Reset animations when not loading
      dotAnimations.forEach(anim => anim.setValue(0));
      logoScale.setValue(1);
    }
  }, [isLoading]);

  if (!isLoading) return null;

  return (
    <View style={styles.overlay}>
      <View style={styles.container}>
        {/* Logo Section */}
        <Animated.View style={styles.logoContainer}>
          <Image
            source={require('../../assets/images/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </Animated.View>

        {/* Dots Section */}
        <View style={styles.dotsContainer}>
          {dotAnimations.map((anim, index) => (
            <Animated.View
              key={index}
              style={[
                styles.dot,
                {
                  backgroundColor: DOT_COLORS[index],
                  opacity: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.3, 1],
                  }),
                  transform: [
                    {
                      scale: anim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.8, 1.2],
                      }),
                    },
                  ],
                },
              ]}
            />
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 255, 255)',
    zIndex: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  logoContainer: {
    marginBottom: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 200,
    height: 200,
  },
  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 10,
  },
});

export default Loader;
