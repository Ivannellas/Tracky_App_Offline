import React from 'react';
import { View, Image, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getBrandMeta } from '../utils/walletBrands';

export default function WalletCardLogo({
  icon,
  size = 24,
  iconColor = '#FFFFFF',
  pillBg = 'rgba(255, 255, 255, 0.18)',
  borderColor = 'rgba(255, 255, 255, 0.45)',
}) {
  const brand = getBrandMeta(icon);
  const radius = Math.round(size * 0.32);

  if (brand) {
    if (brand.source) {
      const imgSize = Math.round(size * 0.76);
      return (
        <View
          style={[
            styles.brandBadge,
            {
              width: size,
              height: size,
              borderRadius: radius,
              backgroundColor: '#FFFFFF',
              borderColor,
            },
          ]}
        >
          <Image
            source={brand.source}
            style={{
              width: imgSize,
              height: imgSize,
              borderRadius: Math.round(imgSize * 0.22),
            }}
            resizeMode="contain"
          />
        </View>
      );
    }

    const text = brand.monogram || brand.shortName?.slice(0, 2).toUpperCase() || 'W';
    const fontSize =
      text.length >= 3
        ? Math.max(7, Math.round(size * 0.32))
        : Math.max(8, Math.round(size * 0.38));

    return (
      <View
        style={[
          styles.brandBadge,
          {
            width: size,
            height: size,
            borderRadius: radius,
            backgroundColor: brand.badgeBg || brand.defaultColor || '#1E293B',
            borderColor,
          },
        ]}
      >
        <Text style={[styles.monogramText, { fontSize }]} numberOfLines={1}>
          {text}
        </Text>
      </View>
    );
  }

  const isCustomOrBrandKey =
    typeof icon === 'string' &&
    (icon.startsWith('brand:') || icon.startsWith('logo:'));

  return (
    <View
      style={[
        styles.iconPill,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: pillBg,
        },
      ]}
    >
      <Ionicons
        name={icon && !isCustomOrBrandKey ? icon : 'wallet-outline'}
        size={Math.round(size * 0.58)}
        color={iconColor}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  brandBadge: {
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1,
  },
  monogramText: {
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  iconPill: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});