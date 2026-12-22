import React, { useEffect } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Surface } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import {
    AppDispatch,
    RootState,
    currentScreenLangData,
    userTheme,
    setGlobalLoading,
    fetchStorageUsageStats,
    selectStorageUsageLoading,
    selectStorageUsageTotalSize,
    selectStorageUsageTotalFiles,
    selectStorageUsageDetails,
    clearStorageUsageState,
} from '@store';
import PageContainer from '@components/PageContainer';
import Breadcrumb from '@components/Breadcrumb';
import { ROUTES } from '@constants/route-constants';
import { AppText as Text } from '@components/AppText';
import { CommonStyles as styles } from '@/src/styles/common-styles';

const FOLDER_NAMES_MAP: Record<string, string> = {
    database: "System Database",
    excel: "Excel Imports",
    grn: "GRN Attachments",
    inquiry: "Sales Inquiry Files",
    logo: "Company Logos",
    product: "Product Images",
    quotation: "Quotation Documents",
    user_logo: "User Avatars",
    variant: "Variant Specifications",
    company: "Company",
    vendor: "Vendor",
    customer: "Customer",
    ticket: "Ticket",
    so_return: "So_return",
    sales: "Sales",
    purchase: "Purchase",
    purchase_return: "Purchase Return",
    delivery_challan: "Delivery Challan",
};

const formatBytes = (bytes: number, decimals = 2) => {
    if (bytes === undefined || bytes === null || isNaN(bytes) || bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

const getFolderIcon = (rawName: string): keyof typeof MaterialCommunityIcons.glyphMap => {
    if (rawName === 'excel') return 'file-excel-outline';
    if (rawName === 'logo' || rawName === 'user_logo') return 'image-outline';
    if (rawName === 'product' || rawName === 'variant') return 'package-variant-closed';
    if (rawName === 'database') return 'database';
    return 'folder-outline';
};

const getSizeColor = (formattedSize: string) => {
    const lower = formattedSize.toLowerCase();
    if (lower.includes('gb') || lower.includes('tb')) return '#DC2626'; // Red
    if (lower.includes('mb')) return '#D97706'; // Orange-Yellow
    if (lower.includes('kb')) return '#16A34A'; // Green
    return '#6B7280'; // Muted Gray
};

const StorageUsageScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const selectedTheme = useSelector(userTheme);

    const t = useSelector(currentScreenLangData("layout")) || {};
    const c = useSelector(currentScreenLangData("common")) || {};

    const isLoading = useSelector(selectStorageUsageLoading);
    const totalSize = useSelector(selectStorageUsageTotalSize);
    const totalFiles = useSelector(selectStorageUsageTotalFiles);
    const details = useSelector(selectStorageUsageDetails) || [];

    useEffect(() => {
        dispatch(setGlobalLoading(true));
        dispatch(fetchStorageUsageStats())
            .finally(() => dispatch(setGlobalLoading(false)));

        return () => {
            dispatch(clearStorageUsageState());
        };
    }, [dispatch]);

    const formattedTotal = formatBytes(totalSize);
    const breadcrumbPaths = [
        { label: t.history || 'History', route: ROUTES.MAIN.DASHBOARD },
        { label: t.storage_usage || 'Storage Usage' },
    ];

    if (isLoading && details.length === 0) {
        return (
            <View style={[styles.screenContainer, styles.centerContent]}>
                <ActivityIndicator size="large" color={selectedTheme.primary} />
            </View>
        );
    }

    return (
        <PageContainer title={t.storage_usage || 'Storage Usage'}>
            <ScrollView contentContainerStyle={[styles.screenContent, { paddingBottom: 60 }]} showsVerticalScrollIndicator={false}>
                <Breadcrumb paths={breadcrumbPaths} />

                {/* Total Occupied Space Widget */}
                <Surface style={[styles.card, localStyles.mainCard]} elevation={2}>
                    <Text style={localStyles.cardSubheading}>TOTAL STORAGE OCCUPIED</Text>
                    <Text style={localStyles.largeValue}>{formattedTotal}</Text>
                    <View style={localStyles.progressContainer}>
                        <View style={[localStyles.progressBar, { width: '100%', backgroundColor: selectedTheme.primary }]} />
                    </View>
                </Surface>

                {/* Split Widgets */}
                <View style={localStyles.row}>
                    <Surface style={[styles.card, localStyles.halfCard]} elevation={1}>
                        <Text style={localStyles.cardSubheading}>ACTIVE CATEGORIES</Text>
                        <Text style={localStyles.mediumValue}>{details.length}</Text>
                        <Text style={localStyles.subtext}>Scanned categories</Text>
                    </Surface>

                    <Surface style={[styles.card, localStyles.halfCard]} elevation={1}>
                        <Text style={localStyles.cardSubheading}>TOTAL FILES</Text>
                        <Text style={localStyles.mediumValue}>{totalFiles}</Text>
                        <Text style={localStyles.subtext}>Monitored files</Text>
                    </Surface>
                </View>

                {/* Folder Rankings Card */}
                <Surface style={styles.card} elevation={1}>
                    <Text style={styles.cardTitle}>Folder Occupation Rankings</Text>
                    
                    {details.length === 0 ? (
                        <Text style={[styles.metaText, { textAlign: 'center', marginVertical: 20 }]}>No folders found</Text>
                    ) : (
                        details.map((item: any, idx: number) => {
                            const friendlyName = FOLDER_NAMES_MAP[item.folderName] || item.folderName.charAt(0).toUpperCase() + item.folderName.slice(1);
                            const icon = getFolderIcon(item.folderName);
                            const formattedSize = formatBytes(item.size);
                            const color = getSizeColor(formattedSize);
                            const percentage = item.percentage || 0;
                            const isDb = item.folderName === 'database';

                            return (
                                <View key={item.folderName} style={[localStyles.folderItem, idx < details.length - 1 && localStyles.borderBottom]}>
                                    <View style={styles.rowSpaceBetween}>
                                        <View style={styles.rowAlignCenter}>
                                            <MaterialCommunityIcons 
                                                name={icon} 
                                                size={22} 
                                                color={isDb ? '#06B6D4' : selectedTheme.primary} 
                                                style={{ marginRight: 8 }}
                                            />
                                            <View>
                                                <View style={styles.rowAlignCenter}>
                                                    <Text style={[localStyles.folderTitle, isDb && { color: '#0891B2', fontWeight: 'bold' }]}>
                                                        {friendlyName}
                                                    </Text>
                                                    
                                                </View>
                                                <Text style={styles.nameText}>{item.filesCount} files</Text>
                                            </View>
                                        </View>

                                        <Text style={[localStyles.sizeText, { color }]}>{formattedSize}</Text>
                                    </View>


                                </View>
                            );
                        })
                    )}
                </Surface>
            </ScrollView>
        </PageContainer>
    );
};

const localStyles = StyleSheet.create({
    mainCard: {
        paddingVertical: 20,
    },
    cardSubheading: {
        fontSize: 11,
        fontWeight: '700',
        color: '#9CA3AF',
        letterSpacing: 1.1,
        marginBottom: 8,
    },
    largeValue: {
        fontSize: 28,
        fontWeight: '900',
        color: '#111827',
    },
    mediumValue: {
        fontSize: 24,
        fontWeight: '800',
        color: '#1F2937',
        marginVertical: 4,
    },
    subtext: {
        fontSize: 11,
        color: '#9CA3AF',
    },
    progressContainer: {
        height: 6,
        backgroundColor: '#E5E7EB',
        borderRadius: 3,
        marginTop: 15,
        width: '100%',
        overflow: 'hidden',
    },
    progressBar: {
        height: '100%',
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
        gap: 12,
        marginBottom: 4,
    },
    halfCard: {
        flex: 1,
        padding: 14,
    },
    folderItem: {
        paddingVertical: 14,
    },
    borderBottom: {
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    folderTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: '#374151',
    },
    sizeText: {
        fontSize: 14,
        fontWeight: '800',
    },
    systemBadge: {
        backgroundColor: '#ECFEFF',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        marginLeft: 6,
    },
    systemBadgeText: {
        color: '#0891B2',
        fontSize: 9,
        fontWeight: '800',
        textTransform: 'uppercase',
    },
});

export default StorageUsageScreen;
