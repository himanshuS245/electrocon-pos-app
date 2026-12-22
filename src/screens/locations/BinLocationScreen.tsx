import React, { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, RefreshControl, ScrollView } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter, useFocusEffect } from 'expo-router';
import { IconButton, Surface, FAB } from 'react-native-paper';
import { AppText as Text } from '@components/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppDispatch, currentScreenLangData, userTheme, setGlobalLoading } from '@/src/store';
import { theme as globalTheme } from '@theme';
import PageContainer from '@/src/components/PageContainer';
import PermissionGuard from '@/src/components/PermissionGuard';
import { permissionModule, permissionActions } from '@/src/constants/permission-constants';
import usePermission from '@/src/hooks/use-permission';
import CustomDropdown from '@/src/components/CustomDropdown';
import ConfirmDialog from '@/src/components/ConfirmDialog';
import { fetchAllStores, selectStoresGrouped } from '../store/storeSlice';
import { GetLocationByLocationId, locations_list, locations_list_loading, deleteLocationAsyncThunk, importBinLocationAsyncThunk } from './locationsSlice';
import BinLocationEditModal from './components/BinLocationEditModal';
import Toast from 'react-native-toast-message';
import ImportDataModal from '@/src/components/ImportDataModal';
import { CommonStyles } from '@/src/styles/common-styles';

// @ts-ignore
import binlocationSample from '@assets/binlocation_import_sample.xlsx';

interface PathItem {
    id: number;
    name: string;
}

const BinLocationScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    // const router = useRouter();
    const t = useSelector(currentScreenLangData('location'));
    const c = useSelector(currentScreenLangData('common'));
    const selectedTheme = useSelector(userTheme);
    const { hasPermission } = usePermission();

    const storesGrouped = useSelector(selectStoresGrouped);
    const locations = useSelector(locations_list);
    const isLoading = useSelector(locations_list_loading);

    const stores = React.useMemo(() =>
        storesGrouped.flatMap(group => group.items.map(item => ({
            label: `${item.store_name} (${group.label})`,
            value: item.store_id
        })))
        , [storesGrouped]);

    const [selectedStore, setSelectedStore] = useState<number | null>(null);
    const [path, setPath] = useState<PathItem[]>([{ id: 0, name: 'Root' }]);
    const [modalVisible, setModalVisible] = useState(false);
    const [editData, setEditData] = useState<{ id: number; parentId: number; mode: 'add' | 'edit'; name?: string } | null>(null);
    const [confirmDelete, setConfirmDelete] = useState<any>(null);
    const [isImportLoading, setIsImportLoading] = useState(false);
    const [importVisible, setImportVisible] = useState(false);

    const currentParentId = path[path.length - 1].id;

    const loadStores = useCallback(async () => {
        dispatch(setGlobalLoading(true));
        try {
            await dispatch(fetchAllStores());
        } finally {
            dispatch(setGlobalLoading(false));
        }
    }, [dispatch]);

    const loadLocations = useCallback(async () => {
        if (selectedStore !== null) {
            dispatch(setGlobalLoading(true));
            try {
                await dispatch(GetLocationByLocationId({ parent_location_id: currentParentId, store_id: selectedStore }));
            } finally {
                dispatch(setGlobalLoading(false));
            }
        }
    }, [dispatch, selectedStore, currentParentId]);

    useEffect(() => {
        return () => {
            setSelectedStore(null);
            setPath([{ id: 0, name: 'Root' }]);
        }
    }, []);
    useFocusEffect(
        useCallback(() => {
            loadStores();
            if (selectedStore !== null) {
                loadLocations();
            }
        }, [loadStores, loadLocations, selectedStore, currentParentId])
    );

    const handleDrillDown = (item: any) => {
        if (item.child_count > 0) {
            setPath((prev) => [...prev, { id: item.location_id, name: item.location_name }]);
        }
    };

    const handleBreadcrumbTap = (index: number) => {
        setPath((prev) => prev.slice(0, index + 1));
    };

    const handleAdd = (parentId: number) => {
        setEditData({ id: 0, parentId, mode: 'add' });
        setModalVisible(true);
    };

    const handleEdit = (item: any) => {
        setEditData({ id: item.location_id, parentId: item.parent_location_id, mode: 'edit', name: item.location_name });
        setModalVisible(true);
    };

    const handleDelete = async () => {
        if (!confirmDelete) return;
        const res = await dispatch(deleteLocationAsyncThunk(confirmDelete.location_id));
        if (deleteLocationAsyncThunk.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: 'Location deleted successfully' });
            loadLocations();
        } else {
            const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to delete location');
            Toast.show({ type: 'error', text1: errorMsg });
        }
        setConfirmDelete(null);
    };

    const handleImportLocation = async (values: any) => {
        if (!values.store_id) {
            Toast.show({ type: 'error', text1: 'Please select a store' });
            return false;
        }
        setIsImportLoading(true);
        try {
            const formData = new FormData();
            formData.append('excel', {
                uri: values.excel_file.uri,
                name: values.excel_file.name || 'import.xlsx',
                type: values.excel_file.mimeType || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            } as any);

            if (values.store_id) formData.append('store_id', String(values.store_id));

            const res = await dispatch(importBinLocationAsyncThunk(formData));
            if (importBinLocationAsyncThunk.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Locations imported successfully' });
                loadLocations();
                return true;
            } else {
                const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to import locations');
                Toast.show({ type: 'error', text1: errorMsg });
                return false;
            }
        } catch (error: any) {
            Toast.show({ type: 'error', text1: error?.message || 'Failed to import locations' });
            return false;
        } finally {
            setImportVisible(false);
            setIsImportLoading(false);
        }
    };

    const renderItem = ({ item }: { item: any }) => (
        <Surface style={styles.card} elevation={1}>
            <TouchableOpacity
                style={styles.cardContent}
                onPress={() => item.child_count > 0 ? handleDrillDown(item) : null}
                disabled={item.child_count === 0}
            >
                <View style={styles.cardInfo}>
                    <Text style={styles.locationName}>{item.location_name}</Text>
                    {item.child_count > 0 && (
                        <View style={styles.badge}>
                            <Text style={styles.badgeText}>{item.child_count} children</Text>
                        </View>
                    )}
                </View>
                {item.child_count > 0 && (
                    <MaterialCommunityIcons name="chevron-right" size={24} color="#9CA3AF" />
                )}
            </TouchableOpacity>

            <View style={styles.cardActions}>
                {hasPermission(permissionModule.BIN_LOCATIONS, permissionActions.ADD) && (
                    <IconButton
                        icon="plus-circle-outline"
                        size={20}
                        iconColor={selectedTheme.primary}
                        onPress={() => handleAdd(item.location_id)}
                    />
                )}
                {hasPermission(permissionModule.BIN_LOCATIONS, permissionActions.EDIT) && (
                    <IconButton
                        icon="pencil-outline"
                        size={20}
                        iconColor={globalTheme.colors.primary}
                        onPress={() => handleEdit(item)}
                    />
                )}
                {hasPermission(permissionModule.BIN_LOCATIONS, permissionActions.DELETE) && (
                    <IconButton
                        icon="delete-outline"
                        size={20}
                        iconColor={globalTheme.colors.error}
                        onPress={() => setConfirmDelete(item)}
                    />
                )}
            </View>
        </Surface>
    );

    return (
        <PermissionGuard resource={permissionModule.BIN_LOCATIONS}>
            <View style={styles.container}>
                <PageContainer title={t.locations}>
                    <View style={styles.headerSelection}>
                        <CustomDropdown
                            options={stores}
                            label={t.select_store}
                            placeholder={t.select_store}
                            value={selectedStore}
                            onSelect={(val) => {
                                setSelectedStore(val);
                                setPath([{ id: 0, name: 'Root' }]);
                            }}
                        />
                        {selectedStore && hasPermission(permissionModule.BIN_LOCATIONS, permissionActions.IMPORT) && <View>
                            <TouchableOpacity
                                style={styles.importBtn}
                                onPress={() => setImportVisible(true)}
                                activeOpacity={0.75}
                            >
                                <MaterialCommunityIcons name="file-import-outline" size={20} color={selectedTheme.primary} />
                                <Text style={{ color: selectedTheme.primary }}>{t.import_locaiton}</Text>
                            </TouchableOpacity>
                        </View>}
                    </View>

                    {selectedStore && (
                        <>
                            <View style={styles.breadcrumbContainer}>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.breadcrumbContent}>
                                    {path.map((p, index) => (
                                        <React.Fragment key={p.id}>
                                            <TouchableOpacity onPress={() => handleBreadcrumbTap(index)}>
                                                <Text style={[
                                                    styles.breadcrumbItem,
                                                    index === path.length - 1 && { color: selectedTheme.primary, fontWeight: '700' }
                                                ]}>
                                                    {index === 0 ? t.locations : p.name}
                                                </Text>
                                            </TouchableOpacity>
                                            {index < path.length - 1 && (
                                                <MaterialCommunityIcons name="chevron-right" size={16} color="#9CA3AF" style={{ marginHorizontal: 4 }} />
                                            )}
                                        </React.Fragment>
                                    ))}
                                </ScrollView>
                            </View>

                            <FlatList
                                data={locations}
                                keyboardShouldPersistTaps="handled"
                                keyExtractor={(item) => String(item.location_id)}
                                renderItem={renderItem}
                                contentContainerStyle={styles.listContent}
                                refreshControl={
                                    <RefreshControl refreshing={isLoading} onRefresh={loadLocations} colors={[selectedTheme.primary]} />
                                }
                                ListEmptyComponent={
                                    !isLoading ? (
                                        <View style={styles.emptyView}>
                                            <MaterialCommunityIcons name="map-marker-off-outline" size={64} color="#D1D5DB" />
                                            <Text style={styles.emptyText}>{t.no_available_option}</Text>
                                        </View>
                                    ) : null
                                }
                            />
                        </>
                    )}
                </PageContainer>

                {selectedStore && hasPermission(permissionModule.BIN_LOCATIONS, permissionActions.ADD) && (
                    <FAB
                        icon="plus"
                        style={[styles.fab, { backgroundColor: selectedTheme.primary }]}
                        onPress={() => handleAdd(currentParentId)}
                        label={currentParentId === 0 ? t.add_root : undefined}
                        color="#fff"
                    />
                )}

                <ConfirmDialog
                    visible={!!confirmDelete}
                    message={c.delete_confirm_message}
                    onConfirm={handleDelete}
                    onCancel={() => setConfirmDelete(null)}
                    type="delete"
                />

                <BinLocationEditModal
                    visible={modalVisible}
                    onClose={() => setModalVisible(false)}
                    onSuccess={loadLocations}
                    storeId={selectedStore!}
                    parentId={editData?.parentId ?? 0}
                    editId={editData?.id ?? 0}
                    mode={editData?.mode ?? 'add'}
                    initialName={editData?.name}
                    storeName={storesGrouped.flatMap(g => g.items).find(s => s.store_id === selectedStore)?.store_name || ''}
                />


                {importVisible && (
                    <ImportDataModal
                        visible={importVisible}
                        onHide={() => setImportVisible(false)}
                        title={t.import_locaiton}
                        sampleFileName={'binlocation_import_sample.xlsx'}
                        sampleAsset={binlocationSample}
                        onImport={handleImportLocation}
                        isLoading={isImportLoading}
                        isShowStoreDD={true}
                    />
                )}
            </View>
        </PermissionGuard>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F9FAFB',
    },
    headerSelection: {
        padding: globalTheme.spacing.m,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    importBtn: {
        ...CommonStyles.rowAlignCenter,
        gap: 5,
        alignSelf: 'flex-end',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
        borderWidth: 1,
        backgroundColor: '#F0FDF9',
        borderColor: '#D1FAE5',
    },
    breadcrumbContainer: {
        backgroundColor: '#fff',
        paddingVertical: 10,
        paddingHorizontal: globalTheme.spacing.m,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    breadcrumbContent: {
        alignItems: 'center',
    },
    breadcrumbItem: {
        fontSize: 14,
        color: '#6B7280',
        fontWeight: '500',
    },
    listContent: {
        padding: globalTheme.spacing.m,
        paddingBottom: 100,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        marginBottom: 12,
        ...CommonStyles.rowAlignCenter,
        overflow: 'hidden',
    },
    cardContent: {
        flex: 1,
        padding: 16,
        ...CommonStyles.rowSpaceBetween,
    },
    cardInfo: {
        flex: 1,
    },
    locationName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111827',
    },
    badge: {
        marginTop: 4,
        backgroundColor: '#F3F4F6',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
        alignSelf: 'flex-start',
    },
    badgeText: {
        fontSize: 11,
        color: '#4B5563',
        fontWeight: '500',
    },
    cardActions: {
        ...CommonStyles.rowAlignCenter,
        paddingRight: 8,
        borderLeftWidth: 1,
        borderLeftColor: '#F3F4F6',
    },
    fab: {
        position: 'absolute',
        margin: 16,
        right: 0,
        bottom: 0,
    },
    emptyView: {
        ...CommonStyles.centerContent,
        paddingTop: 80,
    },
    emptyText: {
        marginTop: 12,
        fontSize: 16,
        color: '#9CA3AF',
    },
});

export default BinLocationScreen;
