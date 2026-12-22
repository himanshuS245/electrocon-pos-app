import { StyleSheet } from 'react-native';
import { theme } from '@theme';

export const commonItemCardStyles = StyleSheet.create({
    card: {
        marginVertical: theme.spacing.xxs,
        marginHorizontal: theme.spacing.m,
        padding: 10,
        backgroundColor: '#fff',
        borderRadius: theme.spacing.sl,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: theme.spacing.sl,
    },
    productImage: {
        width: 50,
        height: 50,
        borderRadius: theme.spacing.s,
    },
    productInfo: {
        flex: 1,
    },
    productName: {
        fontWeight: '800',
        color: '#1E293B',
        fontSize: 13,
    },
    hsnText: {
        color: '#64748B',
        marginTop: theme.spacing.xxs,
        fontSize: 11,
    },
    gstRate: {
        color: theme.colors.primary,
        fontWeight: '700',
        marginTop: theme.spacing.xxs,
        fontSize: 11,
    },
    totalSection: {
        alignItems: 'flex-end',
    },
    itemTotalLabel: {
        color: '#94A3B8',
        textTransform: 'uppercase',
        fontWeight: '700',
        fontSize: 10,
    },
    itemTotalValue: {
        fontWeight: '900',
        color: theme.colors.primary,
        marginTop: theme.spacing.xxs,
        fontSize: 13,
    },
    divider: {
        marginVertical: 6,
        backgroundColor: '#F1F5F9',
    },
    itemEditRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: theme.spacing.s,
        marginBottom: 6,
    },
    itemEditCol: {
        flex: 1,
    },
    viewGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        backgroundColor: '#F8FAFC',
        padding: theme.spacing.ss,
        borderRadius: theme.spacing.s,
    },
    viewItem: {
        flex: 1,
    },
    viewLabel: {
        color: '#94A3B8',
        textTransform: 'uppercase',
        fontWeight: '700',
    },
    viewValue: {
        color: '#334155',
        fontWeight: '600',
        marginTop: theme.spacing.xxs,
    },
    taxSummary: {
        marginTop: 8,
        gap: theme.spacing.xs,
    },
    taxRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    taxLabel: {
        color: '#64748B',
        fontSize: 11,
    },
    taxValue: {
        color: '#334155',
        fontWeight: '600',
        fontSize: 11,
    },
    deleteBtn: {
        marginTop: theme.spacing.s,
        padding: theme.spacing.xss,
        borderRadius: theme.spacing.xss,
        backgroundColor: '#FEF2F2',
    },
    nlcContainer: {
        backgroundColor: '#F1F5F9',
        padding: 6,
        borderRadius: theme.spacing.s,
        marginTop: 6,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    nlcLabel: {
        fontWeight: '700',
        color: '#64748B',
    },
    nlcValue: {
        fontWeight: '800',
        color: theme.colors.primary,
    },
    discountTypeToggle: {
        flexDirection: 'row',
        height: 32,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        overflow: 'hidden',
        backgroundColor: '#fff',
        marginTop: 4,
    },
    discountTypeBtn: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    discountTypeText: {
        fontWeight: '700',
        color: '#64748B',
        fontSize: 12,
    },
    discountTypeTextActive: {
        color: '#fff',
    },
    // Meta/Badge styles
    badge: {
        backgroundColor: '#F1F5F9',
        paddingHorizontal: theme.spacing.xss,
        paddingVertical: theme.spacing.xxs,
        borderRadius: theme.spacing.xs,
    },
    badgeText: {
        color: '#475569',
        fontWeight: '700',
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.s,
        marginTop: theme.spacing.xs,
    },
    metadataFooter: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: theme.spacing.s,
        marginTop: theme.spacing.xs,
        marginBottom: theme.spacing.s,
    },
    metadataBadge: {
        flexDirection: 'row',
        backgroundColor: '#F1F5F9',
        paddingHorizontal: theme.spacing.s,
        paddingVertical: theme.spacing.xs,
        borderRadius: theme.spacing.xss,
        alignItems: 'center',
    },
    metadataLabel: {
        color: '#64748B',
        fontWeight: '600',
    },
    metadataValue: {
        color: '#1E293B',
        fontWeight: '700',
    },
    // Info/Data Grid (3-column layout)
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        backgroundColor: '#F8FAFC',
        padding: theme.spacing.s,
        borderRadius: theme.spacing.s,
        marginBottom: theme.spacing.s,
    },
    infoCol: {
        alignItems: 'center',
    },
    infoLabel: {
        color: '#94A3B8',
        textTransform: 'uppercase',
        fontWeight: '700',
    },
    infoValue: {
        color: '#334155',
        fontWeight: '600',
        marginTop: theme.spacing.xxs,
    },
    poNumber: {
        color: '#64748B',
        marginTop: theme.spacing.xxs,
    },
    toggleLabel: {
        color: '#64748B',
        marginBottom: theme.spacing.xs,
    },
    errorText: {
        color: theme.colors.error,
        fontSize: 10,
        fontWeight: '600',
        marginTop: 2,
    },
    fieldLabel: {
        fontSize: 11,
        color: '#64748B',
        marginBottom: 4,
        fontWeight: '600',
    },
    gridEditContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginHorizontal: -4,
        marginTop: 8,
    },
    gridEditCol: {
        width: '33.33%',
        paddingHorizontal: 4,
        marginBottom: 8,
    },
});
