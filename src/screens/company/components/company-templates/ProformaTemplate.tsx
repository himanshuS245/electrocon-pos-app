import React from 'react';
import { View } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { CommonStyles as styles } from '@/src/styles/common-styles';

const ProformaTemplate = () => {
    return (
        <View style={styles.templateContainer}>
            <View style={styles.proformaBadge}>
                <Text style={styles.proformaText}>PROFORMA INVOICE</Text>
            </View>

            <View style={styles.templateHeader}>
                <View style={styles.templateCompanyInfo}>
                    <Text style={styles.templateCompanyName}>ABC Supermarket Pvt. Ltd.</Text>
                    <Text style={styles.templateCompanyAddress}>45 Green Plaza, Alkapuri, Vadodara</Text>
                </View>
                <View style={styles.templateInvoiceTitleContainer}>
                    <Text style={styles.templateInvoiceNumber}>#PF-2025-456</Text>
                    <Text style={styles.templateCompanyAddress}>Valid Until: 15/01/2026</Text>
                </View>
            </View>

            <View style={styles.templateDivider} />

            <View style={styles.templateDetailsRow}>
                <View style={styles.templateDetailColumn}>
                    <Text style={styles.templateDetailLabel}>Client:</Text>
                    <Text style={styles.templateDetailValue}>XYZ Supplier Pvt. Ltd.</Text>
                </View>
                <View style={styles.templateDetailColumn}>
                    <Text style={styles.templateDetailLabel}>Date:</Text>
                    <Text style={styles.templateDetailValue}>28/12/2025</Text>
                </View>
            </View>

            <View style={styles.templateTableHeader}>
                <Text style={[styles.templateTableText, styles.templateTableTextBold, styles.templateColItem]}>Description</Text>
                <Text style={[styles.templateTableText, styles.templateTableTextBold, styles.templateColQty]}>Qty</Text>
                <Text style={[styles.templateTableText, styles.templateTableTextBold, styles.templateColAmount]}>Total</Text>
            </View>

            <View style={styles.templateTableRow}>
                <Text style={[styles.templateTableText, styles.templateColItem]}>Bulk Order - LED Bulbs</Text>
                <Text style={[styles.templateTableText, styles.templateColQty]}>100</Text>
                <Text style={[styles.templateTableText, styles.templateColAmount]}>15000.00</Text>
            </View>

            <View style={styles.templateCalculationSection}>
                <View style={styles.templateCalcRow}>
                    <Text style={styles.templateCalcLabel}>Estimated Total</Text>
                    <Text style={styles.templateCalcValue}>15000.00</Text>
                </View>
                <View style={[styles.templateCalcRow, styles.templateTotalRow]}>
                    <Text style={styles.templateTotalLabel}>Grand Total</Text>
                    <Text style={styles.templateTotalValue}>₹17700.00</Text>
                </View>
            </View>

            <View style={[styles.templateFooter, { marginTop: 40 }]}>
                <Text style={styles.noteTitle}>Important Note:</Text>
                <Text style={styles.noteText}>This is a proforma invoice and not a commercial invoice. Prices are valid for 15 days.</Text>
            </View>
        </View>
    );
};


export default ProformaTemplate;
