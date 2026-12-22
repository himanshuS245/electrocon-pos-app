import React from 'react';
import { View } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { CommonStyles as styles } from '@/src/styles/common-styles';

const TallyTemplate = () => {
    return (
        <View style={styles.tallyContainer}>
            <View style={styles.tallyHeader}>
                <Text style={styles.tallyTitle}>Tax Invoice</Text>
            </View>

            <View style={styles.tallyInfoGrid}>
                <View style={[styles.tallyCol, styles.tallyBorderRight]}>
                    <Text style={styles.templateDetailLabel}>Consignee</Text>
                    <Text style={styles.templateDetailValue}>ABC Supermarket Pvt. Ltd.</Text>
                    <Text style={styles.templateCompanyAddress}>45 Green Plaza, Alkapuri, Vadodara</Text>
                </View>
                <View style={styles.tallyCol}>
                    <View style={styles.tallySubRow}>
                        <View style={[styles.tallySubCol, styles.tallyBorderRight]}>
                            <Text style={styles.templateDetailLabel}>Invoice No.</Text>
                            <Text style={styles.templateDetailValue}>001</Text>
                        </View>
                        <View style={styles.tallySubCol}>
                            <Text style={styles.templateDetailLabel}>Dated</Text>
                            <Text style={styles.templateDetailValue}>28-Dec-2025</Text>
                        </View>
                    </View>
                    <View style={styles.tallySubRowBorderTop}>
                        <Text style={styles.templateDetailLabel}>Buyer's Order No.</Text>
                        <Text style={styles.templateDetailValue}>PO-2025-X1</Text>
                    </View>
                </View>
            </View>

            <View style={styles.tallyTableContainer}>
                <View style={styles.tallyTableHeader}>
                    <Text style={[styles.tallyTableText, styles.colSn]}>S.No</Text>
                    <Text style={[styles.tallyTableText, styles.colDesc]}>Description of Goods</Text>
                    <Text style={[styles.tallyTableText, styles.colQty]}>Quantity</Text>
                    <Text style={[styles.tallyTableText, styles.colRate]}>Rate</Text>
                    <Text style={[styles.tallyTableText, styles.colAmount]}>Amount</Text>
                </View>
                <View style={styles.tallyTableRow}>
                    <Text style={[styles.tallyTableText, styles.colSn]}>1</Text>
                    <Text style={[styles.tallyTableText, styles.colDesc]}>LED Bulb 9W (HSN: 9405)</Text>
                    <Text style={[styles.tallyTableText, styles.colQty]}>10 PCS</Text>
                    <Text style={[styles.tallyTableText, styles.colRate]}>150.00</Text>
                    <Text style={[styles.tallyTableText, styles.colAmount]}>1500.00</Text>
                </View>
                <View style={styles.tallyTableRow}>
                    <Text style={[styles.tallyTableText, styles.colSn]}>2</Text>
                    <Text style={[styles.tallyTableText, styles.colDesc]}>USB Cable 1m (HSN: 8544)</Text>
                    <Text style={[styles.tallyTableText, styles.colQty]}>2 PCS</Text>
                    <Text style={[styles.tallyTableText, styles.colRate]}>250.00</Text>
                    <Text style={[styles.tallyTableText, styles.colAmount]}>500.00</Text>
                </View>
                <View style={styles.tallyTableTotal}>
                    <Text style={[styles.tallyTableText, styles.colDesc, { textAlign: 'right' }]}>Total</Text>
                    <Text style={[styles.tallyTableText, styles.colQty]}>12 PCS</Text>
                    <Text style={[styles.tallyTableText, styles.colAmount, { fontWeight: 'bold' }]}>₹2000.00</Text>
                </View>
            </View>

            <View style={styles.tallyFooter}>
                <View style={styles.tallyFooterCol}>
                    <Text style={styles.tallySmallText}>Amount Chargeable (in words)</Text>
                    <Text style={styles.tallyBoldText}>Indian Rupees Two Thousand Only</Text>
                </View>
                <View style={styles.tallySignature}>
                    <Text style={styles.tallySmallText}>for ABC Supermarket Pvt. Ltd.</Text>
                    <View style={styles.sigSpace} />
                    <Text style={styles.tallySmallText}>Authorised Signatory</Text>
                </View>
            </View>
        </View>
    );
};



export default TallyTemplate;
