/**
 * Receipt Helpers for React Native
 * Handles image normalization and conversion for receipt rendering
 */

/**
 * Normalizes the includeImage flag from various sources (props, search params)
 * @param value The value to normalize
 * @param fallback Fallback value if normalization fails
 * @returns 'true' | 'false' string
 */
export const normalizeIncludeImageFlag = (value: any, fallback: string = 'false'): string => {
    if (typeof value === 'boolean') {
        return value ? 'true' : 'false';
    }

    if (value === 'true' || value === 'false') {
        return value;
    }

    return fallback;
};

/**
 * Converts a remote URL to a Base64 string compatible with React Native Image source
 * @param url The remote image URL
 * @returns Promise resolving to base64 string
 */
export const urlToBase64 = async (url: string): Promise<string> => {
    try {
        const response = await fetch(url);
        const blob = await response.blob();

        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                resolve(reader.result as string);
            };
            reader.onerror = (e) => {
                reject(new Error(`Failed to read blob: ${e}`));
            };
            reader.readAsDataURL(blob);
        });
    } catch (error) {
        console.error('Error converting URL to base64:', error);
        return '';
    }
};

interface GroupedImagesParams {
    items: any[];
    productIdKey: string;
    productNameKey: string;
}

/**
 * Aggregates product and variant images from items and converts them to base64
 * @param params Aggregation parameters
 * @returns Array of grouped image objects
 */
export const convertGroupedImages = async ({
    items,
    productIdKey,
    productNameKey
}: GroupedImagesParams): Promise<any[]> => {
    const apiBaseURL = process.env.EXPO_PUBLIC_MINIO_BUCKET_PATH || '';
    const groups: Record<string, any> = {};

    for (const item of items || []) {
        const productId = item?.[productIdKey];
        const productName = item?.[productNameKey];

        if (!productId) continue;

        if (!groups[productId]) {
            groups[productId] = {
                product_id: productId,
                product_name: productName,
                variant_images: [],
                product_images: [],
            };
        }

        const group = groups[productId];

        // Process Variant Images
        if (item?.variant_image && Array.isArray(item.variant_image)) {
            for (const img of item.variant_image) {
                if (img?.upload_id && img?.path) {
                    const url = `${apiBaseURL}/${img.path}`;
                    const base64 = await urlToBase64(url);
                    if (base64) {
                        group.variant_images.push({
                            base64,
                            filename: img.original_name,
                            upload_id: img.upload_id,
                        });
                    }
                }
            }
        }

        // Process Product Images
        if (item?.product_image && Array.isArray(item.product_image)) {
            for (const img of item.product_image) {
                if (img?.upload_id && img?.path) {
                    const url = `${apiBaseURL}/${img.path}`;
                    const base64 = await urlToBase64(url);
                    if (base64) {
                        group.product_images.push({
                            base64,
                            filename: img.original_name,
                            upload_id: img.upload_id,
                        });
                    }
                }
            }
        }
    }

    return Object.values(groups).filter(
        (g: any) => g.variant_images.length > 0 || g.product_images.length > 0
    );
};
