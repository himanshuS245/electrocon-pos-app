import React from 'react';
import { TouchableOpacity, View, StyleSheet, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { AppText as Text } from './AppText';
import { Utils } from '@/src/services';
import { theme } from '@theme';

interface DataTableImageProps {
    images: any[] | undefined;
    onPress?: () => void;
    containerStyle?: ViewStyle;
}

const DataTableImage: React.FC<DataTableImageProps> = ({ images, onPress, containerStyle }) => {
    const firstImage = images?.[0]?.path;
    const totalCount = images?.length || 0;

    if (!firstImage) {
        return (
            <View style={[styles.placeholder, containerStyle]}>
                <Text style={styles.placeholderText}>-</Text>
            </View>
        );
    }

    return (
        <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={[styles.container, containerStyle]}>
            <Image
                source={{ uri: Utils.getUploadUrl(firstImage) ?? undefined }}
                style={styles.image}
                contentFit="cover"
                transition={200}
            />
            {totalCount > 1 && (
                <View style={styles.badge}>
                    <Text style={styles.badgeText}>+{totalCount - 1}</Text>
                </View>
            )}
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    container: {
        position: 'relative',
        alignSelf: 'center',
    },
    image: {
        width: 60,
        height: 60,
        borderRadius: 8,
    },
    badge: {
        position: 'absolute',
        bottom: -4,
        right: -4,
        backgroundColor: 'rgba(0,0,0,0.8)',
        borderRadius: 10,
        paddingHorizontal: 6,
        paddingVertical: 2,
        minWidth: 24,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderColor: 'white',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.22,
        shadowRadius: 2.22,
        elevation: 3,
    },
    badgeText: {
        color: 'white',
        fontSize: 10,
        fontWeight: 'bold',
    },
    placeholder: {
        width: 60,
        height: 60,
        borderRadius: 8,
        backgroundColor: '#F3F4F6',
        justifyContent: 'center',
        alignItems: 'center',
    },
    placeholderText: {
        color: '#9CA3AF',
        fontSize: 16,
    },
});

export default DataTableImage;
