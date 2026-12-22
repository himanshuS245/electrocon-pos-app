import React from 'react';
import { View } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { CommonStyles as styles } from '@/src/styles/common-styles';

const ThermalTemplate = () => {
    return (
        <View style={styles.thermalWrapper}>
            <View style={styles.thermalContainer}>
                <View style={styles.thermalHeader}>
                    <Text style={styles.thermalCompanyName}>ABC Supermarket</Text>
                    <Text style={styles.thermalAddress}>45 Green Plaza, Alkapuri, Vadodara</Text>
                    <Text style={styles.thermalAddress}>GSTIN: 24ABCDE9876Z5Y1</Text>
                </View>

                <Text style={styles.thermalDashLine}>----------------------------------</Text>
                <Text style={styles.thermalInvoiceType}>TAX INVOICE</Text>
                <Text style={styles.thermalDashLine}>----------------------------------</Text>

                <View style={styles.thermalInfoRow}>
                    <Text style={styles.thermalSmallText}>Inv: #001</Text>
                    <Text style={styles.thermalSmallText}>Date: 28/12/2025</Text>
                </View>
                <Text style={styles.thermalSmallText}>Cashier: Admin</Text>

                <Text style={styles.thermalDashLine}>----------------------------------</Text>
 
                <View style={styles.thermalTableHeader}>
                    <Text style={[styles.thermalTableText, styles.templateColItem]}>Item</Text>
                    <Text style={[styles.thermalTableText, styles.templateColQty]}>Qty</Text>
                    <Text style={[styles.thermalTableText, styles.templateColRate]}>Price</Text>
                </View>

                <View style={styles.thermalItemRow}>
                    <Text style={[styles.thermalTableText, styles.templateColItem]}>LED Bulb 9W</Text>
                    <Text style={[styles.thermalTableText, styles.templateColQty]}>10</Text>
                    <Text style={[styles.thermalTableText, styles.templateColRate]}>1500.00</Text>
                </View>
                <View style={styles.thermalItemRow}>
                    <Text style={[styles.thermalTableText, styles.templateColItem]}>USB Cable 1m</Text>
                    <Text style={[styles.thermalTableText, styles.templateColQty]}>2</Text>
                    <Text style={[styles.thermalTableText, styles.templateColRate]}>500.00</Text>
                </View>

                <Text style={styles.thermalDashLine}>----------------------------------</Text>
 
                <View style={styles.thermalTotalRow}>
                    <Text style={styles.thermalTotalLabel}>SUB TOTAL:</Text>
                    <Text style={styles.thermalTotalValue}>2000.00</Text>
                </View>
                <View style={styles.thermalTotalRow}>
                    <Text style={styles.thermalTotalLabel}>TOTAL GST:</Text>
                    <Text style={styles.thermalTotalValue}>360.00</Text>
                </View>
                <View style={[styles.thermalTotalRow, { marginTop: 5 }]}>
                    <Text style={[styles.thermalTotalLabel, styles.thermalGrandTotal]}>GRAND TOTAL:</Text>
                    <Text style={[styles.thermalTotalValue, styles.thermalGrandTotal]}>₹2360.00</Text>
                </View>

                <Text style={styles.thermalDashLine}>----------------------------------</Text>
 
                <View style={styles.thermalFooter}>
                    <Text style={styles.thermalFooterText}>Thank You! Visit Again!</Text>
                    <Text style={styles.thermalFooterText}>28/12/2025 14:30:22</Text>
                </View>
            </View>
        </View>
    );
};



export default ThermalTemplate;
