import React from 'react';
import { AppText as Text } from '../components/AppText';
import moment from 'moment';
import { StorageKeys, StorageService } from '../services/storage';

type AuthData = {
  token?: string | null;
  user?: any;
  companiesList?: any[] | null;
};

export class Utils {
  static RUPEES_SYMBOL = '₹';
  static DEFAULT_LANGUAGE = 'en';
  static DEFAULT_DATE_FORMAT_CALENDARDDMMYY = 'dd/mm/yy';
  static DEFAULT_DATE_TIME_FORMAT = 'DD/MM/YYYY hh:mm:ss A';
  static DEFAULT_DATE_FORMATDDMMYYYY = 'DD/MM/YYYY';

  static DateFormate = (date: any, format = Utils.DEFAULT_DATE_TIME_FORMAT) => {
    if (!date) return '-';
    return moment(date).format(format);
  };

  static getUploadUrl = (logoPath: string | null | undefined) => {
    if (!logoPath) return null;
    if (logoPath.startsWith('http')) return logoPath;
    const baseURL = process.env.EXPO_PUBLIC_MINIO_BUCKET_PATH || '';
    console.log('process.env.EXPO_PUBLIC_MINIO_BUCKET_PATH ', process.env.EXPO_PUBLIC_MINIO_BUCKET_PATH);
    return `${baseURL.replace(/\/$/, '')}/${logoPath.replace(/^\//, '')}`;
  };

  static DaysAgo = (date: any) => {
    if (!date) return '';
    const today = moment();
    const givenDate = moment(date);
    return today.diff(givenDate, 'days');
  };

  static PRICE_DECIMAL = (value: string | number | null | undefined) => {
    if (!value || value === '0.00' || value === 0) return '-';
    return parseFloat(String(value)).toFixed(2);
  };

  static QUANTITY_DECIMAL = (value: string | number | null | undefined) => {
    if (!value || value === '0.00' || value === 0) return '0.00';
    return parseFloat(String(value)).toFixed(2);
  };

  static NumberFormate = (value: string | number | null | undefined) => {
    if (value === null || value === undefined || value === '' || isNaN(Number(value))) return '0.00';
    return parseFloat(String(value)).toFixed(2);
  };

  static NumberFormat = (value: string | number | null | undefined) => {
    return Utils.NumberFormate(value);
  };

  static ALLOW_QTY_DECIMAL = 2;

  static themeColors = [
    { colorId: 10, primary: '#00457A', hover: '#2775B0', focus: '#083A60', shadow: 'rgba(8, 58, 96, 0.25)' },
    { colorId: 15, primary: '#2775B0', hover: '#3A8AC7', focus: '#1A5B8F', shadow: 'rgba(39, 117, 176, 0.25)' },
    { colorId: 20, primary: '#523CCC', hover: '#6653D2', focus: '#523CCC', shadow: 'rgba(82, 60, 204, 0.25)' },
    { colorId: 30, primary: '#1BA09C', hover: '#38C4C0', focus: '#199894', shadow: 'rgba(25, 152, 148, 0.25)' },
    { colorId: 40, primary: '#FB8C00', hover: '#FFA726', focus: '#EF6C00', shadow: 'rgba(239, 108, 0, 0.25)' },
    { colorId: 50, primary: '#E53935', hover: '#EF5350', focus: '#C62828', shadow: 'rgba(198, 40, 40, 0.25)' },
    { colorId: 60, primary: '#607D8B', hover: '#78909C', focus: '#455A64', shadow: 'rgba(69, 90, 100, 0.25)' },
    { colorId: 70, primary: '#795548', hover: '#8D6E63', focus: '#5D4037', shadow: 'rgba(93, 64, 55, 0.25)' },
    { colorId: 80, primary: '#000000', hover: '#000000', focus: '#000000', shadow: 'rgba(0, 0, 0, 0.25)' },
  ];

  static toTitleCase = (str?: string) => {
    return (
      str
        ?.toLowerCase()
        .split(' ')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ') || ''
    );
  };

  static RupeesDisplay = (value: string | number | null | undefined) => {
    if (!value || value === '0.00' || value === '0' || value === 0) return `${Utils.RUPEES_SYMBOL}0.00`;
    return Utils.RUPEES_SYMBOL + parseFloat(String(value)).toFixed(2);
  };

  static formatAddress = (
    line1?: string,
    line2?: string,
    city?: string,
    state?: string,
    zipcode?: string
  ) => {
    const line1And2 = [line1, line2].filter(Boolean).join(', ');
    const cityAndState = [city, state].filter(Boolean).join(', ');
    const mainAddress = [line1And2, cityAndState].filter(Boolean).join(', ');

    if (zipcode) {
      return mainAddress ? `${mainAddress} - ${zipcode}` : zipcode;
    }

    return mainAddress || '-';
  };

  static StarDisplay = () => <Text style={{ color: 'red' }}>*</Text>;

  static statusTabsCreate = (statusData: any[], extraTab: any[]) => {
    // Separate into sequenced and non-sequenced
    const sequenced = statusData.filter((r) => r?.config?.sequence !== undefined);
    const nonSequenced = statusData.filter((r) => r?.config?.sequence === undefined);

    // Sort sequenced by sequence value
    sequenced.sort((a, b) => a?.config?.sequence - b?.config?.sequence);

    // Final status list: All + sorted sequenced + others
    return [
      ...extraTab, // default first tab
      ...sequenced,
      ...nonSequenced,
    ];
  };

  static storeAuthData = async ({ token, user, companiesList }: AuthData) => {
    if (token) {
      await StorageService.setItem(StorageKeys.AUTH_TOKEN, token);
    }

    if (user) {
      await StorageService.setItem(StorageKeys.USER_DATA, JSON.stringify(user));

      if (user.config) {
        await StorageService.setItem(StorageKeys.USER_CONFIG, JSON.stringify(user.config));
      }
    }

    if (companiesList) {
      await StorageService.setItem(StorageKeys.COMPANIES_LIST, JSON.stringify(companiesList));
    }
  };

  static clearAuthData = async () => {
    await StorageService.removeItem(StorageKeys.AUTH_TOKEN);
    await StorageService.removeItem(StorageKeys.USER_DATA);
    await StorageService.removeItem(StorageKeys.USER_CONFIG);
    await StorageService.removeItem(StorageKeys.COMPANIES_LIST);
  };

  static getStoredUser = async () => {
    const user = await StorageService.getItem(StorageKeys.USER_DATA);
    return user ? JSON.parse(user) : null;
  };

  static storeUserConfig = async (config: Record<string, any>) => {
    await StorageService.setItem(StorageKeys.USER_CONFIG, JSON.stringify(config));
  };

  static getStoredUserConfig = async () => {
    const config = await StorageService.getItem(StorageKeys.USER_CONFIG);
    return config ? JSON.parse(config) : null;
  };

  static getAllowDecimal = (data: any) => {
    const findUOM = data?.allowUoms ? data?.allowUoms?.find((uom: any) => uom.uom_id === (data.uom_id || data.base_uom_id)) : null;
    return findUOM?.is_decimal_allow ? true : false;
  };

  static validateSingleReason = (rows: any[], currentIdField: string, currentId: any, isEnabling: boolean) => {
    if (!isEnabling) return true;
    const otherReasons = rows.filter(r => r[currentIdField] !== currentId && r?.config?.reason === true);
    return otherReasons.length === 0;
  };
}

export default Utils;
