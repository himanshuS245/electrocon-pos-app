import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import CommissionPersonFormModal from '@screens/commission_person/components/CommissionPersonFormModal';

export default function CommissionPersonFormRoute() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/masters/commission-person');
    }
  };

  return (
    <CommissionPersonFormModal
      visible={true}
      onHide={handleClose}
      isEdit={isEdit}
      editId={id || null}
      onSuccess={handleClose}
    />
  );
}
