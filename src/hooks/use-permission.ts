import { useCallback, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { permissionActions, getAllPermissionCodes } from '../constants/permission-constants';
import { hasPermission as checkPermission, getSuperAdminPermissions, getUserPermissions } from '../helpers/permission-helper';
import { RootState } from '../store';

export const usePermission = () => {
    const auth = useSelector((s: RootState) => s.auth);
    const profilePermissions = auth.profile?.data?.permissions ?? auth.user?.permissions;
    const rawSuperAdmin = auth.user?.super_admin_permissions ?? auth.profile?.data?.super_admin_permissions;

    const permissions = useMemo(() => {
        if (!profilePermissions) return [];
        if (typeof profilePermissions === 'string') return profilePermissions.split(',').map((p: string) => p.trim()).filter(Boolean);
        if (Array.isArray(profilePermissions)) return profilePermissions.map((p: any) => String(p).trim()).filter(Boolean);
        return [];
    }, [profilePermissions]);

    const superAdminPermissions = useMemo(() => {
        // If EXPO_PUBLIC_BYPASS_SUPER_ADMIN is not set in env or not explicitly 'false', treat bypass as true
        if (process.env.EXPO_PUBLIC_BYPASS_SUPER_ADMIN !== 'false') {
            return getAllPermissionCodes();
        }
        if (!rawSuperAdmin) {
            return [];
        }
        if (typeof rawSuperAdmin === 'string') return rawSuperAdmin.split(',').map((p: string) => p.trim()).filter(Boolean);
        if (Array.isArray(rawSuperAdmin)) return rawSuperAdmin.map((p: any) => String(p).trim()).filter(Boolean);
        return [];
    }, [rawSuperAdmin]);

    const hasPermission = useCallback((moduleOrCode: string | number, action: string = permissionActions.VIEW): boolean => {
        return checkPermission(moduleOrCode, action);
    }, []);

    return { hasPermission, permissions, superAdminPermissions };
};

export default usePermission;
