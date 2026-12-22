import { StyleSheet } from 'react-native';
import { theme } from '@theme';

export const templateStyles = StyleSheet.create({
    container: {
        backgroundColor: '#fff',
        padding: 15,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        margin: 10,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 15,
    },
    companyInfo: {
        flex: 1,
    },
    companyName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1a202c',
    },
    companyAddress: {
        fontSize: 12,
        color: '#4a5568',
        marginTop: 2,
    },
    invoiceTitleContainer: {
        alignItems: 'flex-end',
    },
    invoiceTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#2d3748',
    },
    invoiceNumber: {
        fontSize: 12,
        color: '#718096',
    },
    divider: {
        height: 1,
        backgroundColor: '#edf2f7',
        marginVertical: 10,
    },
    detailsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    detailColumn: {
        flex: 1,
    },
    detailLabel: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#718096',
        textTransform: 'uppercase',
    },
    detailValue: {
        fontSize: 13,
        color: '#2d3748',
        fontWeight: '600',
    },
    tableHeader: {
        flexDirection: 'row',
        backgroundColor: '#f8fafc',
        paddingVertical: 8,
        paddingHorizontal: 4,
        borderBottomWidth: 1,
        borderBottomColor: '#e2e8f0',
    },
    tableRow: {
        flexDirection: 'row',
        paddingVertical: 8,
        paddingHorizontal: 4,
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9',
    },
    tableText: {
        fontSize: 11,
        color: '#475569',
    },
    tableTextBold: {
        fontWeight: 'bold',
    },
    colItem: { flex: 2 },
    colQty: { flex: 1, textAlign: 'center' },
    colRate: { flex: 1, textAlign: 'right' },
    colAmount: { flex: 1, textAlign: 'right' },
    calculationSection: {
        marginTop: 15,
        alignItems: 'flex-end',
    },
    calcRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '50%',
        marginVertical: 2,
    },
    calcLabel: {
        fontSize: 12,
        color: '#64748b',
    },
    calcValue: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#1e293b',
    },
    totalRow: {
        borderTopWidth: 1,
        borderTopColor: '#e2e8f0',
        paddingTop: 4,
        marginTop: 4,
    },
    totalLabel: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#0f172a',
    },
    totalValue: {
        fontSize: 14,
        fontWeight: 'bold',
        color: theme.colors.primary,
    },
    footer: {
        marginTop: 20,
        alignItems: 'center',
    },
    thanksText: {
        fontSize: 12,
        fontStyle: 'italic',
        color: '#64748b',
    }
});
