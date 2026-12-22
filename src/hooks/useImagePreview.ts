import { useState, useCallback } from 'react';
import { Utils } from '@/src/services';

export const useImagePreview = () => {
    const [imagePreview, setImagePreview] = useState<{
        visible: boolean;
        images: string[];
        index: number;
    }>({
        visible: false,
        images: [],
        index: 0,
    });

    const handleImageClick = useCallback((images: any[] | undefined) => {
        const imageUrls: string[] = (images || [])
            .map((img: any) => Utils.getUploadUrl(img.path))
            .filter((url): url is string => url !== null);

        if (imageUrls.length > 0) {
            setImagePreview({
                visible: true,
                images: imageUrls,
                index: 0,
            });
        }
    }, []);

    const closeImagePreview = useCallback(() => {
        setImagePreview((prev) => ({ ...prev, visible: false }));
    }, []);

    return {
        imagePreview,
        setImagePreview,
        handleImageClick,
        closeImagePreview,
    };
};
