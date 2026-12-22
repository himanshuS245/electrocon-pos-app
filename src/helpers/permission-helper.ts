import { store } from "../store";
import permissionsMaster, { permissionActions, getAllPermissionCodes } from "../constants/permission-constants";

export const getSuperAdminPermissions = (): string[] => {
    // 1. TOP PRIORITY: If EXPO_PUBLIC_BYPASS_SUPER_ADMIN is not available or not 'false', consider bypass true and allow all
    if (process.env.EXPO_PUBLIC_BYPASS_SUPER_ADMIN !== 'false') {
        return getAllPermissionCodes();
    }

    try {
        const authState = store.getState()?.auth;
        const raw = authState?.user?.super_admin_permissions ?? authState?.profile?.data?.super_admin_permissions;
        if (raw) {
            if (typeof raw === 'string') {
                return raw.split(',').map((p: string) => p.trim()).filter(Boolean);
            }
            if (Array.isArray(raw)) {
                return raw.map((p: any) => String(p).trim()).filter(Boolean);
            }
        }
    } catch {
        // Continue to fallback check below
    }

    return [];
};

export const getUserPermissions = (): string[] => {
    try {
        const authState = store.getState()?.auth;
        const raw = authState?.user?.permissions ?? authState?.profile?.data?.permissions;
        if (!raw) return [];
        if (typeof raw === 'string') {
            return raw.split(',').map((p: string) => p.trim()).filter(Boolean);
        }
        if (Array.isArray(raw)) {
            return raw.map((p: any) => String(p).trim()).filter(Boolean);
        }
        return [];
    } catch {
        return [];
    }
};

export const hasPermission = (moduleNameOrCode: string | number, action: string = permissionActions.VIEW): boolean => {
    try {
        const userPermissions = getUserPermissions();
        // If EXPO_PUBLIC_BYPASS_SUPER_ADMIN is not set in env or not explicitly 'false', treat bypass as true
        const isBypass = process.env.EXPO_PUBLIC_BYPASS_SUPER_ADMIN !== 'false';

        let targetCode: string | null = null;

        // Support for raw numeric codes
        if (typeof moduleNameOrCode === 'number' || (!isNaN(Number(moduleNameOrCode)) && typeof moduleNameOrCode === 'string')) {
            targetCode = String(moduleNameOrCode);
        } else if (!moduleNameOrCode) {
            return true;
        } else {
            // Support for Module + Action
            const moduleData = permissionsMaster?.modules?.find(
                (m: any) => m?.name && String(m.name).toLowerCase() === String(moduleNameOrCode).toLowerCase()
            );

            if (moduleData?.permissions && moduleData.permissions[action] !== undefined) {
                targetCode = String(moduleData.permissions[action]);
            }
        }

        if (!targetCode) return false;

        // Tier 1 Check: Super Admin must explicitly permit this code (unless bypassed)
        if (!isBypass) {
            const superAdminPermissions = getSuperAdminPermissions();
            if (!superAdminPermissions || superAdminPermissions.length === 0) {
                return false;
            }
            if (!superAdminPermissions.includes(targetCode)) {
                return false;
            }
        }

        // Tier 2 Check: User must also have this code (or wildcard)
        if (userPermissions.includes('*') || userPermissions.includes('all')) {
            return true;
        }

        return userPermissions.includes(targetCode);
    } catch (err) {
        console.warn("hasPermission check failed:", err);
        return false;
    }
};
