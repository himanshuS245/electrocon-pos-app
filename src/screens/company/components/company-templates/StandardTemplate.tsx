import React from 'react';
import { View } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { CommonStyles as styles } from '@/src/styles/common-styles';

const StandardTemplate = () => {
    return (
        <View style={styles.templateContainer}>
            <View style={styles.templateHeader}>
                <View style={styles.templateCompanyInfo}>
                    <Text style={styles.templateCompanyName}>ABC Supermarket Pvt. Ltd.</Text>
                    <Text style={styles.templateCompanyAddress}>45 Green Plaza, Alkapuri, Vadodara, Gujarat - 390007</Text>
                    <Text style={styles.templateCompanyAddress}>GSTIN: 24ABCDE9876Z5Y1</Text>
                </View>
                <View style={styles.templateInvoiceTitleContainer}>
                    <Text style={styles.templateInvoiceTitle}>INVOICE</Text>
                    <Text style={styles.templateInvoiceNumber}>#INV-2025-001</Text>
                </View>
            </View>

            <View style={styles.templateDivider} />

            <View style={styles.templateDetailsRow}>
                <View style={styles.templateDetailColumn}>
                    <Text style={styles.templateDetailLabel}>Bill To:</Text>
                    <Text style={styles.templateDetailValue}>XYZ Supplier Pvt. Ltd.</Text>
                    <Text style={styles.templateCompanyAddress}>Market Street 12, Vadodara, Gujarat</Text>
                </View>
                <View style={styles.templateDetailColumn}>
                    <Text style={styles.templateDetailLabel}>Date:</Text>
                    <Text style={styles.templateDetailValue}>28/12/2025</Text>
                </View>
            </View>

            <View style={styles.templateTableHeader}>
                <Text style={[styles.templateTableText, styles.templateTableTextBold, styles.templateColItem]}>Item</Text>
                <Text style={[styles.templateTableText, styles.templateTableTextBold, styles.templateColQty]}>Qty</Text>
                <Text style={[styles.templateTableText, styles.templateTableTextBold, styles.templateColRate]}>Rate</Text>
                <Text style={[styles.templateTableText, styles.templateTableTextBold, styles.templateColAmount]}>Amount</Text>
            </View>

            <View style={styles.templateTableRow}>
                <Text style={[styles.templateTableText, styles.templateColItem]}>LED Bulb 9W</Text>
                <Text style={[styles.templateTableText, styles.templateColQty]}>10</Text>
                <Text style={[styles.templateTableText, styles.templateColRate]}>150.00</Text>
                <Text style={[styles.templateTableText, styles.templateColAmount]}>1500.00</Text>
            </View>
            <View style={styles.templateTableRow}>
                <Text style={[styles.templateTableText, styles.templateColItem]}>USB Cable 1m</Text>
                <Text style={[styles.templateTableText, styles.templateColQty]}>2</Text>
                <Text style={[styles.templateTableText, styles.templateColRate]}>250.00</Text>
                <Text style={[styles.templateTableText, styles.templateColAmount]}>500.00</Text>
            </View>

            <View style={styles.templateCalculationSection}>
                <View style={styles.templateCalcRow}>
                    <Text style={styles.templateCalcLabel}>Sub Total</Text>
                    <Text style={styles.templateCalcValue}>2000.00</Text>
                </View>
                <View style={styles.templateCalcRow}>
                    <Text style={styles.templateCalcLabel}>GST (18%)</Text>
                    <Text style={styles.templateCalcValue}>360.00</Text>
                </View>
                <View style={[styles.templateCalcRow, styles.templateTotalRow]}>
                    <Text style={styles.templateTotalLabel}>Total</Text>
                    <Text style={styles.templateTotalValue}>₹2360.00</Text>
                </View>
            </View>

            <View style={styles.templateFooter}>
                <Text style={styles.templateThanksText}>Thank you! Visit again!</Text>
            </View>
        </View>
    );
};

export default StandardTemplate;
