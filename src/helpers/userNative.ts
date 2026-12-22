/**
 * Collects native client environment details for React Native (Expo).
 * Store this JSON in ONE column (user_native).
 * Collected ONLY at login.
 *
 * Mirrors the web userNative.js shape exactly:
 *  { network, browser, os, device, hardware, locale, session }
 */

import { Platform, Dimensions, PixelRatio } from 'react-native';

export const getUserNativeDetails = () => {
    /* ---------------- OS INFO ---------------- */
    const osName = Platform.OS; // 'android' | 'ios' | 'windows' | 'macos' | 'web'
    const osVersion = Platform.Version
        ? String(Platform.Version)
        : null;

    /* ---------------- SCREEN / HARDWARE ---------------- */
    const { width, height } = Dimensions.get('window');
    const pixelRatio = PixelRatio.get();

    /* ---------------- LOCALE ---------------- */
    let language: string | null = null;
    let languages: string[] = [];
    try {
        // Intl is available in React Native (JSC & Hermes both support it)
        language = Intl.DateTimeFormat().resolvedOptions().locale || null;
        languages = language ? [language] : [];
    } catch (_) {
        language = null;
    }

    /* ---------------- TIMEZONE ---------------- */
    let timezone: string | null = null;
    try {
        timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || null;
    } catch (_) {
        timezone = null;
    }

    /* ---------------- FINAL STRUCTURE (same shape as web) ---------------- */
    return {
        wsc: {
            is_web: false,
        },

        network: {
            // IP & geo MUST be added by backend
            ip_address: null,
            ip_version: null,
            proxy_ip: null,
            country: null,
            region: null,
            city: null
        },

        browser: {
            // Not a browser — use app identifier
            name: 'Simpli-Pos App',
            version: null,
            engine: null,
            user_agent: `ReactNative/${Platform.OS}/${osVersion}`
        },

        os: {
            name: osName,
            version: osVersion,
            platform: Platform.OS,
            timezone
        },

        device: {
            type: 'Mobile',  // React Native apps are always mobile/tablet
            touch: true      // always true for mobile devices
        },

        hardware: {
            screen: `${Math.round(width)}x${Math.round(height)}`,
            pixel_ratio: pixelRatio,
            cpu_cores: null,    // not accessible in RN
            memory_gb: null     // not accessible in RN
        },

        locale: {
            language,
            languages
        },

        session: {
            login_method: 'password',
            online: true,   // assume online at login (no netinfo dependency)
            login_time: new Date().toISOString()
        }
    };
};
