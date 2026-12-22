import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { AppText as Text } from '@components/AppText';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@theme';
import moment from 'moment';

interface SimpliDateTimePickerProps {
  label: string;
  required?: boolean;
  value: string; // ISO or YYYY-MM-DD format for date, HH:mm for time
  onChange: (value: string) => void;
  onError?: (hasError: boolean) => void;
  mode?: 'date' | 'time' | 'datetime';
  error?: string;
  placeholder?: string;
  minimumDate?: Date;
  maximumDate?: Date;
  selectedDate?: string; // Current date selection when mode="time" to check for today
  disabled?: boolean;
  containerStyle?: any;
  dense?: boolean;
  style?: any;
  outlineStyle?: any;
}

const SimpliDateTimePicker: React.FC<SimpliDateTimePickerProps> = ({
  label,
  required = false,
  value,
  onChange,
  onError,
  mode = 'date',
  error,
  placeholder,
  minimumDate: propsMinimumDate,
  maximumDate: propsMaximumDate,
  selectedDate,
  disabled = false,
  containerStyle,
  dense = false,
  style,
  outlineStyle,
}) => {
  const [show, setShow] = useState(false);
  const [pickerMode, setPickerMode] = useState<'date' | 'time'>(mode === 'time' ? 'time' : 'date');
  const [internalError, setInternalError] = useState('');

  const parseDateValue = (rawValue: string): Date => {
    const strict = moment(rawValue, 'YYYY-MM-DD', true);
    const m = strict.isValid() ? strict : moment(rawValue);
    return m.isValid() ? new Date(m.year(), m.month(), m.date()) : new Date();
  };

  const displayValue = value ? (
    mode === 'time' ? moment(value, 'HH:mm').format('hh:mm A') : moment(parseDateValue(value)).format('DD/MM/YYYY')
  ) : placeholder;

  const validateSelection = (selectedDateValue: Date): string => {
    if (mode === 'time') {
      const now = new Date();
      const isToday = !selectedDate || moment(selectedDate).isSame(now, 'day');
      const isPast = selectedDate && moment(selectedDate).isBefore(now, 'day');

      if (isPast) {
        return 'Selected date is in the past';
      }

      if (isToday) {
        const minAllowed = new Date(now.getTime() + 9 * 60 * 1000);
        if (selectedDateValue.getHours() < now.getHours() ||
          (selectedDateValue.getHours() === now.getHours() && selectedDateValue.getMinutes() < now.getMinutes())) {
          return 'Time cannot be in the past';
        }

        const scheduledTime = new Date();
        scheduledTime.setHours(selectedDateValue.getHours(), selectedDateValue.getMinutes(), 0, 0);

        if (scheduledTime.getTime() < minAllowed.getTime()) {
          return 'Please select a time at least 10 minutes from now';
        }
      }
    } else if (mode === 'date') {
      const minDate = propsMinimumDate;
      const minDay = minDate ? new Date(minDate) : null;
      if (minDay) {
        minDay.setHours(0, 0, 0, 0);
      }
      const maxDay = propsMaximumDate ? new Date(propsMaximumDate) : null;
      if (maxDay) {
        maxDay.setHours(23, 59, 59, 999);
      }
      const selected = new Date(selectedDateValue);
      selected.setHours(0, 0, 0, 0);

      if (minDay && selected.getTime() < minDay.getTime()) {
        return propsMinimumDate ? 'Date is before minimum allowed date' : 'Date cannot be in the past';
      }
      if (maxDay && selected.getTime() > maxDay.getTime()) {
        return 'Date cannot be in the future';
      }
    }
    return '';
  };

  React.useEffect(() => {
    if (value) {
      const dateToValidate = mode === 'time'
        ? moment(`2000-01-01 ${value}`).toDate()
        : parseDateValue(value);

      const validationMsg = validateSelection(dateToValidate);
      setInternalError(validationMsg);
      onError?.(!!validationMsg);
    } else {
      setInternalError('');
      onError?.(false);
    }
  }, [value, selectedDate, mode, propsMinimumDate, propsMaximumDate]);

  const handlePickerChange = (event: DateTimePickerEvent, selectedDateValue?: Date) => {
    if (event.type === 'dismissed') {
      setShow(false);
      return;
    }

    if (selectedDateValue) {
      if (mode === 'datetime' && pickerMode === 'date') {
        if (Platform.OS === 'android') {
          setPickerMode('time');
          setShow(false);
          setTimeout(() => setShow(true), 100);
        }
      }

      if (mode === 'date') {
        onChange(moment(selectedDateValue).format('YYYY-MM-DD'));
        setShow(false);
      } else if (mode === 'time') {
        onChange(moment(selectedDateValue).format('HH:mm'));
        setShow(false);
      }
    }
  };

  const getSmartMinDate = () => {
    const now = new Date();
    // Default min date is usually today
    const minDate = propsMinimumDate;

    if (mode === 'time') {
      // Check if picking time for TODAY
      const isToday = !selectedDate || moment(selectedDate).isSame(now, 'day');
      if (isToday) {
        // Enforce Now + 10 Minutes (Note: iOS respects this, Android skips it)
        return new Date(now.getTime() + 10 * 60 * 1000);
      }
    }

    return minDate;
  };

  const pickerValue = React.useMemo(() => {
    if (value) {
      return mode === 'time'
        ? moment(`2000-01-01 ${value}`).toDate()
        : parseDateValue(value);
    }

    // If no value, set a smart default
    const now = new Date();
    if (mode === 'time') {
      // Default to now + 10 mins for better UX if it's today
      const isToday = !selectedDate || moment(selectedDate).isSame(now, 'day');
      if (isToday) {
        return new Date(now.getTime() + 10 * 60 * 1000);
      }
    }
    return now;
  }, [value, mode, selectedDate]);

  return (
    <View style={[styles.container, dense && { marginBottom: 0 }, containerStyle]}>
      {label && (
        <Text style={[styles.label, dense && { fontSize: 11, marginBottom: 2 }]}>
          {label}
          {required ? <Text style={{ color: '#EF4444' }}> *</Text> : null}
        </Text>
      )}
      <TouchableOpacity
        style={[
          styles.inputContainer,
          dense && { height: 38, paddingHorizontal: 10, borderRadius: 10, borderColor: '#E2E8F0' },
          outlineStyle,
          style,
          (error || internalError) ? styles.inputError : {}
        ]}
        onPress={() => {
          if (disabled) return;
          setPickerMode(mode === 'time' ? 'time' : 'date');
          setShow(true);
        }}
        activeOpacity={disabled ? 1 : 0.7}
      >
        <Text style={[styles.valueText, dense && { fontSize: 13 }, !value && styles.placeholderText]}>
          {displayValue}
        </Text>
        <MaterialCommunityIcons
          name={mode === 'time' ? 'clock-outline' : 'calendar-month-outline'}
          size={dense ? 18 : 22}
          color={theme.colors.primary}
        />
      </TouchableOpacity>

      {(error || internalError) && (
        <Text style={styles.errorText}>
          {internalError || error}
        </Text>
      )}

      {show && (
        <DateTimePicker
          value={pickerValue}
          mode={pickerMode}
          is24Hour={false}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handlePickerChange}
          minimumDate={getSmartMinDate()}
          maximumDate={propsMaximumDate}
          accentColor={theme.colors.primary}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: theme.spacing.m,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  inputContainer: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
  },
  inputError: {
    borderColor: '#EF4444',
  },
  valueText: {
    fontSize: 14,
    color: '#111827',
  },
  placeholderText: {
    color: '#9CA3AF',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 11,
    marginTop: 4,
    fontWeight: '600',
  },
});

export default SimpliDateTimePicker;
