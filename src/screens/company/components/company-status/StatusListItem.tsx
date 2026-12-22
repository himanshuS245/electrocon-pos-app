import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { theme } from '@theme';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSelector } from 'react-redux';
import { currentScreenLangData, userTheme } from '@store';
import AppSwitch from '@components/AppSwitch';

interface StatusListItemProps {
    item: any;
    module: 'enquiry' | 'quotation' | 'dc';
    nameField: string;
    isReorderMode: boolean;
    onEdit: (item: any) => void;
    onDelete: (item: any) => void;
    onToggleActive?: (item: any) => void;
    onMoveUp?: (item: any) => void;
    onMoveDown?: (item: any) => void;
    isFirst: boolean;
    isLast: boolean;
}

const StatusListItem: React.FC<StatusListItemProps> = ({
    item,
    module,
    nameField,
    isReorderMode,
    onEdit,
    onDelete,
    onToggleActive,
    onMoveUp,
    onMoveDown,
    isFirst,
    isLast
}) => {
    const t = useSelector(currentScreenLangData('company')) || {};
    const c = useSelector(currentScreenLangData('common')) || {};
    const selectedTheme = useSelector(userTheme);
    const config = item.config || {};

    const renderFlag = (label: string, value: any) => {
        if (!value) return null;
        return (
            <View style={[styles.flag, { backgroundColor: selectedTheme.primary + '20' }]}>
                <Text style={[styles.flagText, { color: selectedTheme.primary }]}>{label}</Text>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <View style={styles.content}>
                <View style={styles.headerRow}>
                    <View style={styles.titleContainer}>
                        <Text style={styles.name}>{item[nameField]}</Text>
                        <Text style={styles.sequence}>{t.sequence}: {item.sequence}</Text>
                    </View>

                    {!isReorderMode ? (
                        <View style={styles.actions}>
                            <TouchableOpacity onPress={() => onEdit(item)} style={styles.iconBtn}>
                                <MaterialCommunityIcons name="pencil-outline" size={20} color={selectedTheme.primary} />
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => onDelete(item)} style={styles.iconBtn}>
                                <MaterialCommunityIcons name="delete-outline" size={20} color={theme.colors.error} />
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <View style={styles.reorderActions}>
                            <TouchableOpacity
                                onPress={() => onMoveUp?.(item)}
                                disabled={isFirst}
                                style={[styles.reorderBtn, isFirst && styles.disabledBtn]}
                            >
                                <MaterialCommunityIcons name="chevron-up" size={24} color={isFirst ? theme.colors.outline : selectedTheme.primary} />
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={() => onMoveDown?.(item)}
                                disabled={isLast}
                                style={[styles.reorderBtn, isLast && styles.disabledBtn]}
                            >
                                <MaterialCommunityIcons name="chevron-down" size={24} color={isLast ? theme.colors.outline : selectedTheme.primary} />
                            </TouchableOpacity>
                        </View>
                    )}
                </View>

                <View style={styles.flagsContainer}>
                    {renderFlag(c.view, config.view)}
                    {renderFlag(c.edit, config.edit)}
                    {renderFlag(c.delete, config.delete)}
                    {(module === 'enquiry' || module === 'quotation') && renderFlag(c.reason, config.reason)}
                    {module === 'dc' && (
                        <>
                            {renderFlag(c.print, config.print)}
                            {renderFlag(c.activity, config.activity)}
                            {renderFlag(t.stock_reduce, item.is_reduce)}
                        </>
                    )}
                </View>

                {module === 'dc' && !isReorderMode && (
                    <View style={styles.toggleRow}>
                        <Text style={styles.toggleLabel}>{t.stock_reduce}</Text>
                        <AppSwitch
                            value={Boolean(item.is_reduce)}
                            onValueChange={() => onToggleActive?.(item)}
                        />
                    </View>
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: theme.colors.surface,
        borderRadius: 12,
        marginBottom: theme.spacing.s,
        padding: theme.spacing.m,
        borderWidth: 1,
        borderColor: theme.colors.outline,
        elevation: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
    },
    content: {
        flex: 1,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: theme.spacing.s,
    },
    titleContainer: {
        flex: 1,
    },
    name: {
        fontSize: 16,
        fontWeight: '700',
        color: theme.colors.onSurface,
    },
    sequence: {
        fontSize: 12,
        color: theme.colors.onSurfaceVariant,
        marginTop: 2,
    },
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    reorderActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.xs,
    },
    iconBtn: {
        padding: 6,
        marginLeft: theme.spacing.xs,
    },
    reorderBtn: {
        padding: 4,
        backgroundColor: theme.colors.background,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: theme.colors.outline,
    },
    disabledBtn: {
        opacity: 0.5,
    },
    flagsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: theme.spacing.xs,
    },
    flag: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
    flagText: {
        fontSize: 10,
        fontWeight: '600',
    },
    toggleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: theme.spacing.m,
        paddingTop: theme.spacing.s,
        borderTopWidth: 1,
        borderTopColor: theme.colors.outline,
    },
    toggleLabel: {
        fontSize: 14,
        color: theme.colors.onSurface,
        fontWeight: '600',
    },
});

export default StatusListItem;
