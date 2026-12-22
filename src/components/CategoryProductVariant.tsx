import React, { useEffect } from 'react';
import { View } from 'react-native';
import { useSelector } from 'react-redux';
import { AppDispatch, currentScreenLangData } from '@store';
import { getAllProductCat, product_cats } from '@screens/product_category/product_category_slice';
import { GetProductByCategory, products_list } from '@screens/product/productSlice';
import { getAllVariantOfProduct, variants_list } from '@screens/product/Variant/variantSlice';
import CustomDropdown from './CustomDropdown';

interface CategoryProductVariantProps {
    visible: boolean;
    formik: any;
    dispatch: AppDispatch;
}

const CategoryProductVariant: React.FC<CategoryProductVariantProps> = ({ visible, formik, dispatch }) => {
    const t = useSelector(currentScreenLangData('common'));
    const categories = useSelector(product_cats);
    const products = useSelector(products_list);
    const variants = useSelector(variants_list);

    useEffect(() => {
        if (visible) {
            dispatch(getAllProductCat());
        }
    }, [visible, dispatch]);

    const categoryOptions = React.useMemo(
        () => categories?.map((cat: any) => ({
            label: cat.code ? `${cat.code} - ${cat.category_name}` : cat.category_name,
            value: cat.category_id
        })) || [],
        [categories]
    );

    const handleCategoryChange = (value: any) => {
        formik.setFieldValue('category_id', value);
        formik.setFieldValue('product_id', null);
        formik.setFieldValue('variant_id', null);
        if (value) {
            dispatch(GetProductByCategory({ category_id: value, store_id: 0 }));
        }
    };

    const handleProductChange = (value: any) => {
        formik.setFieldValue('product_id', value);
        formik.setFieldValue('variant_id', null);
        if (value) {
            dispatch(getAllVariantOfProduct(value));
        }
    };

    return (
        <View>
            <CustomDropdown
                label={t.category}
                placeholder={t.category}
                options={categoryOptions}
                value={formik.values.category_id}
                optionLabel="label"
                optionValue="value"
                onChange={handleCategoryChange}
                showClear
                searchable={true}
            />
            <CustomDropdown
                label={t.product}
                placeholder={t.product}
                options={products || []}
                value={formik.values.product_id}
                optionLabel="product_name"
                optionValue="product_id"
                onChange={handleProductChange}
                disabled={!formik.values.category_id}
                showClear
                searchable={true}
            />
            <CustomDropdown
                label={t.variant}
                placeholder={t.variant}
                options={variants || []}
                value={formik.values.variant_id}
                optionLabel="product_variant_name"
                optionValue="variant_id"
                onChange={(val) => formik.setFieldValue('variant_id', val)}
                disabled={!formik.values.product_id}
                showClear
                searchable={true}
            />
        </View>
    );
};

export default CategoryProductVariant;
