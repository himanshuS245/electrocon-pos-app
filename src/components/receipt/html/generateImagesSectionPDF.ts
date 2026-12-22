interface ImageData {
  base64: string;
}

interface ImageGroup {
  product_id: string | number;
  product_name: string;
  variant_images: ImageData[];
  product_images: ImageData[];
}

interface ImagesSectionPDFProps {
  groupedImagesBase64?: ImageGroup[];
  includeImage?: boolean | string;
  translationKeys?: any;
}

/**
 * HTML String Generator for Images Section
 * Displays product and variant images grouped by product
 */
export const generateImagesSectionPDF = ({
  groupedImagesBase64 = [],
  includeImage,
  translationKeys = {},
}: ImagesSectionPDFProps): string => {
  const shouldRenderImages = includeImage === true || includeImage === 'true';
  const groups = groupedImagesBase64 || [];

  if (!shouldRenderImages || groups?.length === 0) {
    return '';
  }

  const renderImageGrid = (images: ImageData[], type: string, productId: string | number) => {
    if (!images || images.length === 0) return '';

    return `
      <div style="margin-bottom: 12px;">
        <h3 style="margin: 0; font-size: 18px; color: #1e293b;">
          ${type === 'variant' ? (translationKeys.variant_images || 'Variant Images') : (translationKeys.product_images || 'Product Images')}
        </h3>
        <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px;">
          ${images.map((img, idx) => `
            <div key="${type}-${productId}-${idx}">
              <img 
                src="${img.base64}" 
                style="width: 150px; height: 150px; border-radius: 4px; background-color: #f1f5f9; object-fit: cover;" 
                alt="${type} image"
              />
            </div>
          `).join('')}
        </div>
      </div>
    `;
  };

  return `
    <div class="section" style="margin-top: 30px; padding-top: 20px;">
      ${groups.map((group) => `
        <div key="${group.product_id}" style="margin-bottom: 24px; page-break-inside: avoid;">
          <h3 style="font-size: 24px; font-weight: 600; margin: 0 0 8px 0; color: #1e293b;">
            ${group.product_name}
          </h3>
          
          ${renderImageGrid(group.variant_images, 'variant', group.product_id)}
          ${renderImageGrid(group.product_images, 'product', group.product_id)}
        </div>
      `).join('')}
    </div>
  `;
};
