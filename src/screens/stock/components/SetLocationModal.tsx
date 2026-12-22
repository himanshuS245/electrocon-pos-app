import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, currentScreenLangData, GetFullLocationByLocationId } from '@store';
import BottomModal from '@components/BottomModal';
import { AppText as Text } from '@components/AppText';
import { theme } from '@theme';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getLocationsAPI } from '@/src/screens/locations/locationsService';
import { saveProductLocationThunk } from '../stockSlice';
import Toast from 'react-native-toast-message';
import { inventoryStyles as styles } from '@/src/styles/inventory-styles';
import PermissionGuard from '@/src/components/PermissionGuard';
import { permissionActions, permissionModule } from '@constants/permission-constants';

interface LocationNode {
    location_id: string;
    location_name: string;
    child_count: number;
    store_id: string;
    children?: LocationNode[];
    isExpanded?: boolean;
    isLoading?: boolean;
}

interface SetLocationModalProps {
    visible: boolean;
    onHide: () => void;
    item: any;
    onSuccess: () => void;
}

const LocationTreeNode: React.FC<{
    node: LocationNode;
    onExpand: (node: LocationNode) => void;
    onSelect: (node: LocationNode) => void;
    selectedId: string | null;
}> = ({ node, onExpand, onSelect, selectedId }) => {
    const hasChildren = node.child_count > 0;
    const isSelected = selectedId === node.location_id;
    const canSelect = !hasChildren;

    return (
        <View style={styles.treeNodeWrapper}>
            <TouchableOpacity
                style={[
                    styles.treeNodeRow,
                    isSelected && styles.treeNodeSelected
                ]}
                onPress={() => (hasChildren ? onExpand(node) : onSelect(node))}
                activeOpacity={0.7}
            >
                {hasChildren ? (
                    <MaterialCommunityIcons
                        name={node.isExpanded ? "chevron-down" : "chevron-right"}
                        size={20}
                        color={theme.colors.primary}
                    />
                ) : (
                    <MaterialCommunityIcons
                        name={isSelected ? "radiobox-marked" : "radiobox-blank"}
                        size={20}
                        color={isSelected ? theme.colors.primary : "#94A3B8"}
                    />
                )}
                <Text style={[
                    styles.treeNodeLabel,
                    !canSelect && styles.treeNodeDisabled,
                    isSelected && styles.treeNodeSelectedLabel
                ]}>
                    {node.location_name}
                </Text>
                {node.isLoading && <ActivityIndicator size="small" color={theme.colors.primary} style={{ marginLeft: 8 }} />}
            </TouchableOpacity>

            {node.isExpanded && node.children && (
                <View style={styles.treeChildContainer}>
                    {node.children.map(child => (
                        <LocationTreeNode
                            key={child.location_id}
                            node={child}
                            onExpand={onExpand}
                            onSelect={onSelect}
                            selectedId={selectedId}
                        />
                    ))}
                </View>
            )}
        </View>
    );
};

const SetLocationModal: React.FC<SetLocationModalProps> = ({ visible, onHide, item, onSuccess }) => {
    const dispatch = useDispatch<AppDispatch>();
    const [nodes, setNodes] = useState<LocationNode[]>([]);
    const [loading, setLoading] = useState(false);
    const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null);
    const t = useSelector(currentScreenLangData("stock"));

    const fetchNodes = useCallback(async (parentId: string, storeId: string) => {
        try {
            const res = await getLocationsAPI(parentId, storeId);
            return res.data || [];
        } catch (error) {
            console.error("Failed to fetch locations:", error);
            return [];
        }
    }, []);

    useEffect(() => {
        if (visible && item?.store_id) {
            const init = async () => {
                setLoading(true);
                const rootNodes = await fetchNodes(0, item.store_id);
                setNodes(rootNodes);
                setLoading(false);
            };
            init();
        } else if (!visible) {
            setNodes([]);
            setSelectedLocationId(null);
        }
    }, [visible, item, fetchNodes]);

    const updateNodeInTree = (tree: LocationNode[], targetId: string, update: Partial<LocationNode>): LocationNode[] => {
        return tree.map(node => {
            if (node.location_id === targetId) {
                return { ...node, ...update };
            }
            if (node.children) {
                return { ...node, children: updateNodeInTree(node.children, targetId, update) };
            }
            return node;
        });
    };

    const handleExpand = async (node: LocationNode) => {
        if (node.isExpanded) {
            setNodes(prev => updateNodeInTree(prev, node.location_id, { isExpanded: false }));
            return;
        }

        if (node.children) {
            setNodes(prev => updateNodeInTree(prev, node.location_id, { isExpanded: true }));
            return;
        }

        // Fetch children
        setNodes(prev => updateNodeInTree(prev, node.location_id, { isLoading: true }));
        const children = await fetchNodes(node.location_id, item.store_id);
        setNodes(prev => updateNodeInTree(prev, node.location_id, {
            isLoading: false,
            isExpanded: true,
            children
        }));
    };

    const handleSave = async () => {
        if (!selectedLocationId) {
            Toast.show({ type: 'error', text1: 'Please select a location' });
            return;
        }
        let res1 = await dispatch(GetFullLocationByLocationId(String(selectedLocationId)));
        if (GetFullLocationByLocationId.fulfilled.match(res1)) {
            let path = res1.payload.data.path;
            let res2 = await dispatch(saveProductLocationThunk({ store_stock_id: item.store_stock_id, location_id: selectedLocationId, store_stock_location: path }));
            if (saveProductLocationThunk.fulfilled.match(res2)) {
                Toast.show({ type: 'success', text1: 'Location assigned successfully' });
                onSuccess();
                onHide();
            } else {
                const errorMessage = typeof res2.payload == "string" ? res2.payload : "Failed to assign location";
                Toast.show({ type: 'error', text1: errorMessage });
            }
        } else {
            const errorMessage = typeof res1.payload == "string" ? res1.payload : "Failed to assign location";
            Toast.show({ type: 'error', text1: errorMessage });
        }
    };

    return (
        <BottomModal
            visible={visible}
            onHide={onHide}
            title={t.set_location}
            onSubmit={handleSave}
        >
            <PermissionGuard resource={permissionModule.STOCK} action={permissionActions.SET_LOCATION}>
                <View style={{ maxHeight: 500, padding: 16 }}>
                    {loading ? (
                        <ActivityIndicator style={{ margin: 20 }} color={theme.colors.primary} />
                    ) : (
                        <ScrollView style={{ width: '100%' }} showsVerticalScrollIndicator={false}>
                            {nodes.length > 0 ? (
                                nodes.map(node => (
                                    <LocationTreeNode
                                        key={node.location_id}
                                        node={node}
                                        onExpand={handleExpand}
                                        onSelect={(n) => setSelectedLocationId(n.location_id)}
                                        selectedId={selectedLocationId}
                                    />
                                ))
                            ) : (
                                <Text style={{ textAlign: 'center', color: '#64748B', marginTop: 20 }}>No locations found</Text>
                            )}
                        </ScrollView>
                    )}
                </View>
            </PermissionGuard>
        </BottomModal>
    );
};

export default SetLocationModal;
