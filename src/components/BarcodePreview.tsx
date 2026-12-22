import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { SvgXml } from 'react-native-svg';
import { generateBarcodeSvg } from '../utils/barcodeUtils';
import { theme } from '@theme';

interface BarcodePreviewProps {
  text: string;
  bcid?: string;
  scale?: number;
  height?: number;
  includetext?: boolean;
  backgroundColor?: string;
  width?: number;
}

const BarcodePreview: React.FC<BarcodePreviewProps> = ({
  text,
  bcid = 'code128',
  scale = 3,
  height = 80,
  includetext = true,
  backgroundColor = 'white',
  width = 250,
}) => {
  const [barcodeXml, setBarcodeXml] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const generateBarcode = () => {
      try {
        setLoading(true);
        setError(null);

        if (!text) {
          setBarcodeXml(null);
          return;
        }

        const xml = generateBarcodeSvg(text, {
          format: 'CODE128',
          width: 2,
          height: height,
          displayValue: includetext,
          background: backgroundColor === 'white' ? '#ffffff' : backgroundColor,
          margin: 0,
        });

        setBarcodeXml(xml);
      } catch (err: any) {
        setError(err.message || 'Failed to generate barcode');
      } finally {
        setLoading(false);
      }
    };

    generateBarcode();
  }, [text, height, includetext, backgroundColor]);

  return (
    <View style={styles.container}>
      {loading ? (
        <ActivityIndicator size="small" color={theme.colors.primary} />
      ) : error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : barcodeXml ? (
        <View style={{ width: width }}>
          <SvgXml xml={barcodeXml} width="100%" height={height + 20} />
        </View>
      ) : (
        <Text style={styles.placeholderText}>Waiting for input...</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.s,
    backgroundColor: 'white',
    borderRadius: 8,
  },
  errorText: {
    color: theme.colors.error,
    fontSize: 12,
  },
  placeholderText: {
    color: '#94A3B8',
    fontSize: 12,
  },
});

export default BarcodePreview;
