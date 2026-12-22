import { StyleSheet } from 'react-native';
import { theme } from '@theme';

export const addItemStyles = StyleSheet.create({
    container: {
        flex: 1,
        minHeight: 500,
    },
    tabs: {
        marginBottom: theme.spacing.m,
    },
    formScroll: {
        flex: 1,
    },
    searchSection: {
        gap: theme.spacing.s,
        marginBottom: theme.spacing.m,
    },
    scanRow: {
        flexDirection: 'row',
        gap: 8,
        minHeight: 48,
    },
    filterRow: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        position: 'relative',
    },
    searchInput: {
        flex: 1,
        height: 48,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingRight: 35, // Space for clear icon
        backgroundColor: '#fff',
        fontSize: 14,
        color: theme.colors.onSurface,
    },
    dropdownGrid: {
        flexDirection: 'row',
        gap: 8,
    },
    dropdown: {
        flex: 1,
    },
    selectedTab: {
        flex: 1,
    },
    resultsHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: theme.spacing.s,
        marginBottom: 8,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: '#64748B',
        textTransform: 'uppercase',
    },
    resultCount: {
        fontSize: 12,
        color: '#94A3B8',
    },
    searchBtn: {
        height: 48,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 16,
    },
    searchBtnText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 14,
    },
    clearIcon: {
        position: 'absolute',
        right: 8,
        padding: 4,
        zIndex: 1,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: theme.spacing.xl,
        minHeight: 200,
    },
    emptyText: {
        fontSize: 16,
        color: '#94A3B8',
        fontWeight: '500',
        textAlign: 'center',
    },
});