import React, { useState } from 'react';
import { View, StyleSheet, TextInput } from 'react-native';
import { useSelector } from 'react-redux';
import { AppText as Text } from '@components/AppText';
import BottomModal from '@components/BottomModal';
import { currentScreenLangData } from '@store';
import { theme } from '@theme';

interface EwayBillModalProps {
    visible: boolean;
    onHide: () => void;
    onSubmit: (data: { vehNo: string; distanceKm: string }) => void;
    title: string;
    loading?: boolean;
}

const EwayBillModal: React.FC<EwayBillModalProps> = ({
    visible,
    onHide,
    onSubmit,
    title,
    loading
}) => {
    const t = useSelector(currentScreenLangData('sales')) || {} as any;
    const c = useSelector(currentScreenLangData('common')) || {} as any;

    const [vehNo, setVehNo] = useState('');
    const [distanceKm, setDistanceKm] = useState('');
    const [errors, setErrors] = useState({ vehNo: '', distanceKm: '' });

    const handleFormSubmit = () => {
        let newErrors = { vehNo: '', distanceKm: '' };
        let isValid = true;

        if (!vehNo.trim()) {
            newErrors.vehNo = 'Vehicle Number is required';
            isValid = false;
        }
        if (!distanceKm.trim()) {
            newErrors.distanceKm = 'Distance is required';
            isValid = false;
        } else if (isNaN(Number(distanceKm))) {
            newErrors.distanceKm = 'Distance must be a number';
            isValid = false;
        }

        setErrors(newErrors);

        if (isValid) {
            onSubmit({ vehNo, distanceKm });
        }
    };

    return (
        <BottomModal
            visible={visible}
            onHide={onHide}
            title={title}
            onSubmit={handleFormSubmit}
            loading={loading}
            submitLabel={c.generate || 'Generate'}
        >
            <View style={styles.container}>
                <View style={styles.field}>
                    <Text style={styles.label}>Vehicle Number</Text>
                    <TextInput
                        style={[styles.input, errors.vehNo ? styles.inputError : null]}
                        value={vehNo}
                        onChangeText={setVehNo}
                        placeholder="e.g., MH12AB1234"
                        autoCapitalize="characters"
                    />
                    {!!errors.vehNo && <Text style={styles.errorText}>{errors.vehNo}</Text>}
                </View>

                <View style={styles.field}>
                    <Text style={styles.label}>Distance (KM)</Text>
                    <TextInput
                        style={[styles.input, errors.distanceKm ? styles.inputError : null]}
                        value={distanceKm}
                        onChangeText={setDistanceKm}
                        placeholder="e.g., 100"
                        keyboardType="numeric"
                    />
                    {!!errors.distanceKm && <Text style={styles.errorText}>{errors.distanceKm}</Text>}
                </View>
            </View>
        </BottomModal>
    );
};

const styles = StyleSheet.create({
    container: {
        paddingBottom: 24,
    },
    field: {
        marginBottom: 16,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#475569',
        marginBottom: 8,
    },
    input: {
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        color: '#1E293B',
        backgroundColor: '#F8FAFC',
    },
    inputError: {
        borderColor: theme.colors.error,
    },
    errorText: {
        color: theme.colors.error,
        fontSize: 12,
        marginTop: 4,
    }
});

export default EwayBillModal;
