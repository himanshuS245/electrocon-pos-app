import { StorageService, StorageKeys } from './storage';

interface RememberedData {
  encodedEmail: string;
  encodedPassword: string;
  expiresAt: number;
}

const encodeStr = (str: string): string => {
  try {
    return btoa(unescape(encodeURIComponent(str)));
  } catch {
    return str;
  }
};

const decodeStr = (str: string): string => {
  try {
    return decodeURIComponent(escape(atob(str)));
  } catch {
    return str;
  }
};

export const RememberMeService = {
  saveCredentials: async (email: string, password: string, days = 10) => {
    try {
      const payload: RememberedData = {
        encodedEmail: encodeStr(email),
        encodedPassword: encodeStr(password),
        expiresAt: Date.now() + days * 24 * 60 * 60 * 1000,
      };
      await StorageService.setItem(StorageKeys.REMEMBER_ME_CREDS, JSON.stringify(payload));
    } catch (e) {
      console.warn('Error saving remembered credentials:', e);
    }
  },

  getCredentials: async (): Promise<{ email: string; password: string } | null> => {
    try {
      const raw = await StorageService.getItem(StorageKeys.REMEMBER_ME_CREDS);
      if (!raw) return null;

      const data: RememberedData = JSON.parse(raw);

      // 10-day Expiry check
      if (Date.now() > data.expiresAt) {
        await RememberMeService.clearCredentials();
        return null;
      }

      return {
        email: decodeStr(data.encodedEmail),
        password: decodeStr(data.encodedPassword),
      };
    } catch (e) {
      await RememberMeService.clearCredentials();
      return null;
    }
  },

  clearCredentials: async () => {
    try {
      await StorageService.removeItem(StorageKeys.REMEMBER_ME_CREDS);
    } catch (e) {
      // ignore
    }
  },
};

export default RememberMeService;
