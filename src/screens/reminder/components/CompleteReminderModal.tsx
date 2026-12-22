import React, { useState } from 'react';
import { StyleSheet, View, TextInput } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { useDispatch, useSelector } from 'react-redux';
import { currentScreenLangData } from '@store/slices/themeSlice';
import BottomModal from '@components/BottomModal';
import { theme } from '@theme';

interface CompleteReminderModalProps {
  visible: boolean;
  onHide: () => void;
  onComplete: (note: string) => void;
  loading?: boolean;
}

const CompleteReminderModal: React.FC<CompleteReminderModalProps> = ({
  visible,
  onHide,
  onComplete,
  loading = false,
}) => {
  const t = useSelector(currentScreenLangData('common'));
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = () => {
    if (!note.trim()) {
      setError(t.required);
      return;
    }
    setError('');
    onComplete(note.trim());
    setNote('');
  };

  return (
    <BottomModal
      visible={visible}
      onHide={onHide}
      title={t.complete_reminder}
      onSubmit={handleSubmit}
      loading={loading}
      submitLabel={t.complete_reminder}
    >
      <View style={styles.container}>
        <Text style={styles.label}>{t.note}</Text>
        <TextInput
          style={styles.input}
          placeholder={t.write_remarks}
          placeholderTextColor="#9CA3AF"
          multiline
          value={note}
          onChangeText={(text) => {
            setNote(text);
            if (text.trim()) setError('');
          }}
        />
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </View>
    </BottomModal>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: theme.spacing.s,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  input: {
    minHeight: 120,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    color: '#111827',
    backgroundColor: '#FFFFFF',
    textAlignVertical: 'top',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: 4,
    fontWeight: '600',
  },
});

export default CompleteReminderModal;
