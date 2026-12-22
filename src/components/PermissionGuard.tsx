import React, { useEffect, useRef } from 'react';
import { Redirect } from 'expo-router';
import Toast from 'react-native-toast-message';
import usePermission from '../hooks/use-permission';
import { permissionActions } from '../constants/permission-constants';

interface PermissionGuardProps {
    resource?: string;
    action?: string;
    permission?: number | number[]; // numeric OR array (optional)
    fallbackPath?: any;
    showMessage?: boolean;
    children: React.ReactNode;
}

const PermissionGuard: React.FC<PermissionGuardProps> = ({
    resource,
    action = permissionActions.VIEW,
    permission,
    fallbackPath = "/(main)/dashboard",
    showMessage = true,
    children
}) => {
    const { hasPermission } = usePermission();
    const toastShownRef = useRef(false);

    const allowed = permission
        ? Array.isArray(permission)
            ? permission.some(p => hasPermission(p))
            : hasPermission(permission)
        : hasPermission(resource as string, action);

    useEffect(() => {
        if (!allowed && showMessage && !toastShownRef.current) {
            toastShownRef.current = true;
            Toast.show({
                type: 'error',
                text1: 'Access Denied',
                text2: "You don't have permission to view this page",
                visibilityTime: 3000,
            });
        }
    }, [allowed, showMessage]);

    if (!allowed) {
        return <Redirect href={fallbackPath} />;
    }

    return <>{children}</>;
};

export default PermissionGuard;
