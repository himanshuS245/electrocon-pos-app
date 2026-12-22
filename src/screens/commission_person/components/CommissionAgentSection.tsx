import React, { useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import { TextInput, Surface, Divider } from 'react-native-paper';

import { AppDispatch, currentScreenLangData, userTheme } from '@store';
import { theme } from '@theme';
import CustomDropdown from '@components/CustomDropdown';
import { Utils } from '@/src/services';
import {
    getActiveCommissionPersons,
    selectActiveCommissionPersons,
} from '../commissionPersonSlice';

interface CommissionAgentSectionProps {
    companyId?: string | number | null;
    customerId?: string | number | null;
    selectedCommissions: any[];
    netPayable?: number;
    taxableAmount?: number;
    onAdd: (agent: any) => void;
    onRemove: (id: string | number) => void;
    onUpdate: (id: string | number, field: string, value: any, netPayable?: number) => void;
    isView?: boolean;
}

const COMM_TYPE_OPTIONS = [
    { label: '%', value: 'Percentage' },
    { label: '₹', value: 'Fixed' },
];

const CommissionAgentSection: React.FC<CommissionAgentSectionProps> = ({
    companyId,
    customerId,
    selectedCommissions,
    netPayable = 0,
    taxableAmount = 0,
    onAdd,
    onRemove,
    onUpdate,
    isView = false,
}) => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData('commission_person')) as any;
    const c = useSelector(currentScreenLangData('common')) as any;
    const selectedTheme = useSelector(userTheme);
    const activeAgents = useSelector(selectActiveCommissionPersons) || [];

    useEffect(() => {
        if (companyId) {
            dispatch(getActiveCommissionPersons(companyId));
        } else {
            dispatch(getActiveCommissionPersons(undefined));
        }
    }, [companyId, dispatch]);

    // Filter out already-selected agents
    const availableAgents = activeAgents.filter(
        (ag: any) => !selectedCommissions.some((sc) => sc.commission_person_id === ag.commission_person_id)
    );

    const agentOptions = availableAgents.map((ag: any) => ({
        label: `${ag.name || ag.customer_name} (${ag.role || ag.commission_role || 'Agent'})`,
        value: ag.commission_person_id || ag.customer_id,
        ...ag,
    }));

    const isCustomerAlsoCommissionAgent = customerId && selectedCommissions.some(
        (sc: any) => String(sc.commission_person_id) === String(customerId)
    );

    const totalCommission = selectedCommissions.reduce(
        (sum, item) => sum + (Number(item.commission_amount) || 0),
        0
    );

    return (
        <Surface style={styles.card} elevation={1}>
            {/* Section Heading */}
            <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: selectedTheme?.primary || theme.colors.primary }]}>
                    {t?.commission_agent_section || t?.commission_agents || 'Commission Agents'}
                </Text>
            </View>

            {/* Warning Banner if Customer is also Commission Agent */}
            {isCustomerAlsoCommissionAgent && (
                <View style={styles.warningBanner}>
                    <MaterialCommunityIcons name="alert-outline" size={18} color="#B45309" />
                    <Text style={styles.warningText}>
                        The selected Customer is also the Commission Person for this sale.
                    </Text>
                </View>
            )}

            {/* Agent Selector Dropdown */}
            {!isView && (
                <View style={styles.selectContainer}>
                    <CustomDropdown
                        data={agentOptions}
                        value={null}
                        onChange={(val: any) => {
                            const agent = activeAgents.find((ag: any) => (ag.commission_person_id || ag.customer_id) === val);
                            if (agent) onAdd(agent);
                        }}
                        labelField="label"
                        valueField="value"
                        placeholder={t?.select_agent || 'Search & Select Commission Agent...'}
                        style={styles.agentDropdown}
                        searchable
                    />
                </View>
            )}

            {/* List of Commission Agents */}
            {selectedCommissions.length > 0 && (
                <View style={styles.itemsList}>
                    {selectedCommissions.map((comm: any, idx: number) => {
                        const isOverLimit = comm.commission_type === 'Fixed' && taxableAmount > 0 && Number(comm.commission_value || comm.commission_amount || 0) > taxableAmount;
                        return (
                            <View key={comm.commission_person_id} style={styles.agentItemBox}>
                                {/* Header: Agent Name/Role & Remove Button */}
                                <View style={styles.cardHeader}>
                                    <View style={styles.agentInfo}>
                                        <Text style={styles.agentName} numberOfLines={1}>
                                            {comm.name || comm.commission_person_name}
                                        </Text>
                                        <Text style={styles.agentRole} numberOfLines={1}>
                                            {comm.role || comm.commission_person_role || 'Agent'}
                                        </Text>
                                    </View>
                                    {!isView && (
                                        <TouchableOpacity
                                            onPress={() => onRemove(comm.commission_person_id)}
                                            style={styles.removeBtn}
                                            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                                        >
                                            <MaterialCommunityIcons
                                                name="delete-outline"
                                                size={18}
                                                color={theme.colors.error}
                                            />
                                        </TouchableOpacity>
                                    )}
                                </View>

                                <Divider style={styles.cardDivider} />

                                {/* Body: 3 Columns */}
                                <View style={styles.cardBody}>
                                    {/* Col 1: Commission Type */}
                                    <View style={styles.colGroup}>
                                        <Text style={styles.colHeader}>{t?.commission_type || 'Type'}</Text>
                                        {isView ? (
                                            <View style={styles.readOnlyBox}>
                                                <Text style={styles.readOnlyText}>
                                                    {comm.commission_type === 'Fixed' ? '₹ Fixed' : '% Percentage'}
                                                </Text>
                                            </View>
                                        ) : (
                                            <CustomDropdown
                                                data={COMM_TYPE_OPTIONS}
                                                value={comm.commission_type || 'Percentage'}
                                                onChange={(val: any) =>
                                                    onUpdate(comm.commission_person_id, 'commission_type', val, netPayable)
                                                }
                                                labelField="label"
                                                valueField="value"
                                                style={styles.typeDropdown}
                                                placeholder="Type"
                                                searchable={false}
                                            />
                                        )}
                                    </View>

                                    {/* Col 2: Rate / Value */}
                                    <View style={styles.colGroup}>
                                        <Text style={styles.colHeader}>{t?.rate_value || 'Rate / Value'}</Text>
                                        {isView ? (
                                            <View style={styles.readOnlyBox}>
                                                <Text style={styles.readOnlyText}>{comm.commission_value ?? 0}</Text>
                                            </View>
                                        ) : (
                                            <TextInput
                                                mode="outlined"
                                                dense
                                                disabled={comm.commission_type === 'Percentage'}
                                                editable={comm.commission_type !== 'Percentage'}
                                                value={String(comm.commission_value ?? '')}
                                                onChangeText={(val) =>
                                                    onUpdate(comm.commission_person_id, 'commission_value', val, netPayable)
                                                }
                                                keyboardType="decimal-pad"
                                                style={[
                                                    styles.rateInput,
                                                    comm.commission_type === 'Percentage' && { backgroundColor: '#F1F5F9' }
                                                ]}
                                                outlineStyle={styles.inputOutline}
                                                placeholder="0"
                                            />
                                        )}
                                    </View>

                                    {/* Col 3: Calculated Amount */}
                                    <View style={styles.colGroup}>
                                        <Text style={styles.colHeader}>{t?.calculated_amount || 'Calculated Amt'}</Text>
                                        <View style={styles.amountBox}>
                                            <Text style={[styles.amountText, { color: selectedTheme?.primary || theme.colors.primary }]} numberOfLines={1}>
                                                {Utils.NumberFormate(comm.commission_amount || 0)}
                                            </Text>
                                        </View>
                                    </View>
                                </View>

                                {isOverLimit && (
                                    <Text style={{ color: theme.colors.error, fontSize: 11, marginTop: 4 }}>
                                        Commission amount should not be greater than sale amount
                                    </Text>
                                )}
                            </View>
                        );
                    })}

                    {/* Total Commission Row */}
                    <View style={styles.totalRow}>
                        <Text style={styles.totalLabel}>
                            {t?.total_commission || 'Total Commission'}
                        </Text>
                        <Text style={[styles.totalAmount, { color: selectedTheme?.primary || theme.colors.primary }]}>
                            {Utils.NumberFormate(totalCommission)}
                        </Text>
                    </View>
                </View>
            )}
        </Surface>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 12,
        marginVertical: 6,
        gap: 10,
    },
    sectionHeader: {
        marginBottom: 2,
    },
    sectionTitle: {
        fontSize: 15,
        fontWeight: '700',
    },
    warningBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#FEF3C7',
        borderColor: '#FDE68A',
        borderWidth: 1,
        padding: 10,
        borderRadius: 8,
    },
    warningText: {
        flex: 1,
        fontSize: 12,
        color: '#92400E',
        fontWeight: '500',
    },
    selectContainer: {
        marginBottom: 2,
    },
    agentDropdown: {
        height: 40,
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        borderColor: theme.colors.outline,
    },
    itemsList: {
        gap: 8,
    },
    agentItemBox: {
        backgroundColor: '#F8FAFC',
        borderRadius: 8,
        padding: 10,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        gap: 6,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    agentInfo: {
        flex: 1,
    },
    agentName: {
        fontSize: 13,
        fontWeight: '700',
        color: '#1E293B',
    },
    agentRole: {
        fontSize: 11,
        color: '#64748B',
        marginTop: 1,
    },
    removeBtn: {
        padding: 4,
    },
    cardDivider: {
        backgroundColor: '#E2E8F0',
        marginVertical: 2,
    },
    cardBody: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    colGroup: {
        flex: 1,
        gap: 2,
    },
    colHeader: {
        fontSize: 10,
        fontWeight: '600',
        color: '#64748B',
    },
    typeDropdown: {
        height: 34,
        backgroundColor: '#FFFFFF',
        borderRadius: 6,
        borderColor: '#CBD5E1',
        paddingHorizontal: 6,
    },
    rateInput: {
        height: 34,
        backgroundColor: '#FFFFFF',
        fontSize: 12,
    },
    inputOutline: {
        borderRadius: 6,
        borderColor: '#CBD5E1',
    },
    readOnlyBox: {
        height: 34,
        backgroundColor: '#F1F5F9',
        borderRadius: 6,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        justifyContent: 'center',
        paddingHorizontal: 8,
    },
    readOnlyText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#334155',
    },
    amountBox: {
        height: 34,
        backgroundColor: '#F0F9FF',
        borderRadius: 6,
        borderWidth: 1,
        borderColor: '#BAE6FD',
        justifyContent: 'center',
        paddingHorizontal: 6,
    },
    amountText: {
        fontSize: 12,
        fontWeight: '800',
    },
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 12,
        backgroundColor: '#F1F5F9',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginTop: 2,
    },
    totalLabel: {
        fontSize: 12,
        fontWeight: '700',
        color: '#334155',
    },
    totalAmount: {
        fontSize: 13,
        fontWeight: '800',
    },
});

export default CommissionAgentSection;
