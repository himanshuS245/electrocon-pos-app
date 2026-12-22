import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useSelector } from "react-redux";
import { currentScreenLangData } from "@store";
import { usePartySummaryActions } from "./usePartySummaryActions";
import { PartySummaryContent } from "./PartySummaryContent";
import { AppText as Text } from "@components/AppText";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { theme } from "@theme";
import { CommonStyles } from "@styles/common-styles";

interface PartyOutstandingSummaryUIProps {
    type?: string;
    data: any;
    label?: string;
    party_details?: boolean;
    paymentHistory?: any[];
    dense?: boolean;
}

export const PartyOutstandingSummaryUI: React.FC<PartyOutstandingSummaryUIProps> = ({
    type: propType,
    data,
    label = "Summary",
    party_details = true,
    paymentHistory = [],
    dense = false
}) => {
    const t = useSelector(currentScreenLangData("purchase_enquiry"));
    const c = useSelector(currentScreenLangData("common"));

    let type = propType;
    let partyInfo = null;
    if (data?.vendor) {
        partyInfo = data?.vendor;
        if (!type) type = "GRN";
    } else if (data?.customer) {
        partyInfo = data?.customer;
        if (!type) type = "SO";
    }

    //# hook for handle download & print functionality
    const { handleDownload, handlePrint } = usePartySummaryActions({ type, data, paymentHistory, label });

    if (!data) return null;

    const summary = data?.summary || {};
    const orders = data?.pending_grn ? data?.pending_grn : data?.pending_sales_orders ? data?.pending_sales_orders : [];

    return (
        <View style={styles.container}>
            <View style={[styles.header, dense && { marginBottom: 6 }]}>
                <Text style={[styles.title, dense && { fontSize: 14 }]}>{label}</Text>
                {partyInfo && (
                    <View style={CommonStyles.rowAlignCenter}>
                        <TouchableOpacity
                            style={[styles.actionBtn, { marginRight: 8 }]}
                            onPress={handleDownload}
                            activeOpacity={0.7}
                        >
                            <MaterialCommunityIcons name="download-outline" size={20} color={theme.colors.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.actionBtn}
                            onPress={handlePrint}
                            activeOpacity={0.7}
                        >
                            <MaterialCommunityIcons name="printer-outline" size={20} color={theme.colors.primary} />
                        </TouchableOpacity>
                    </View>
                )}
            </View>

            <PartySummaryContent
                type={type}
                summary={summary}
                partyInfo={partyInfo}
                orders={orders}
                paymentHistory={paymentHistory}
                t={t}
                c={c}
                label={label}
                party_details={party_details}
                dense={dense}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: theme.spacing.m,
        paddingHorizontal: theme.spacing.s,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        color: theme.colors.secondary,
    },
    actionBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: theme.colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: theme.colors.outline,
    }
});
