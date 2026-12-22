import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Storage wrapper for Redux Persist (using AsyncStorage for Expo Go compatibility)
 */
export const reduxStorage = {
  setItem: async (key: string, value: string) => {
    try {
      await AsyncStorage.setItem(key, value);
      return true;
    } catch (error) {
      return false;
    }
  },
  getItem: async (key: string) => {
    try {
      const value = await AsyncStorage.getItem(key);
      return value;
    } catch (error) {
      return null;
    }
  },
  removeItem: async (key: string) => {
    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      // Handle error
    }
  },
};

export const StorageKeys = {
  AUTH_TOKEN: 'auth_token',
  USER_DATA: 'user_data',
  USER_CONFIG: 'user_config',
  COMPANIES_LIST: 'companies_list',
  THEME: 'theme',
  LANGUAGE: 'language',
  SETTINGS: 'settings',
  DOWNLOAD_FOLDER_URI: 'download_folder_uri',
  REMEMBER_ME_CREDS: 'remember_me_creds',
};

/**
 * AsyncStorage based Storage Service for direct usage
 */
export const StorageService = {
  setItem: async (key: string, value: string | number | boolean) => {
    try {
      await AsyncStorage.setItem(key, String(value));
    } catch (error) {
      console.error('Error setting storage item:', error);
    }
  },
  getItem: async (key: string) => {
    return await AsyncStorage.getItem(key);
  },
  getNumber: async (key: string) => {
    const value = await AsyncStorage.getItem(key);
    return value ? Number(value) : null;
  },
  getBoolean: async (key: string) => {
    const value = await AsyncStorage.getItem(key);
    return value === 'true';
  },
  removeItem: async (key: string) => {
    await AsyncStorage.removeItem(key);
  },
  clearAll: async () => {
    await AsyncStorage.clear();
  },
};

export default StorageService;
