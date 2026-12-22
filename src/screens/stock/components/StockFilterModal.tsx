import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TextInput } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch } from '@store';
import { currentScreenLangData } from '@store';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import { theme } from '@theme';
import { AppText as Text } from '@components/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFormik } from 'formik';
import { fetchAllStores, selectStoresGrouped } from '@/src/screens/store/storeSlice';
import { getAllVendors, vendors_list } from '@/src/screens/vendor/vendorSlice';
import { getAllProductCat, product_cats } from '@/src/screens/product_category/product_category_slice';
import { GetProductByCategory, products_list } from '@/src/screens/product/productSlice';
import { getAllVariantOfProduct, variants_list } from '@/src/screens/product/Variant/variantSlice';

interface StockFilterModalProps {
    visible: boolean;
    onHide: () => void;
    paginationField: any;
    setPaginationField: (field: any) => void;
}

const StockFilterModal: React.FC<StockFilterModalProps> = ({
    visible,
    onHide,
    paginationField,
    setPaginationField
}) => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData("stock"));
    const c = useSelector(currentScreenLangData("common"));
    const categories = useSelector(product_cats);
    const products = useSelector(products_list);
    const variants = useSelector(variants_list);
    const stores = useSelector(selectStoresGrouped);
    const vendors = useSelector(vendors_list);

    const formik = useFormik({
        initialValues: {
            category_id: paginationField.category_id,
            product_id: paginationField.product_id,
            variant_id: paginationField.variantId?.[0] || null,
            vendor_id: paginationField.vendorIds?.[0] || null,
            store_id: paginationField.storeId
        },
        enableReinitialize: true,
        onSubmit: (values) => {
            setPaginationField({
                ...paginationField,
                category_id: values.category_id,
                product_id: values.product_id,
                variantId: values.variant_id ? [values.variant_id] : null,
                vendorIds: values.vendor_id ? [values.vendor_id] : [],
                storeId: values.store_id,
                pageIndex: 1,
                first: 0
            });
            onHide();
        }
    });

    useEffect(() => {
        if (visible) {
            dispatch(fetchAllStores());
            dispatch(getAllVendors());
            dispatch(getAllProductCat());
        }
    }, [visible, dispatch]);

    // Cascading logic for Category -> Product
    useEffect(() => {
        if (formik.values.category_id) {
            dispatch(GetProductByCategory({ category_id: formik.values.category_id, store_id: 0 }));
        }
    }, [dispatch, formik.values.category_id]);

    // Cascading logic for Product -> Variant
    useEffect(() => {
        if (formik.values.product_id) {
            dispatch(getAllVariantOfProduct(formik.values.product_id));
        }
    }, [dispatch, formik.values.product_id]);

    const storeOptions = React.useMemo(() => {
        let flat: any[] = [];
        stores.forEach((group: any) => {
            group.items.forEach((item: any) => {
                flat.push({ label: `${group.label} - ${item.store_name}`, value: item.store_id });
            });
        });
        return flat;
    }, [stores]);

    const vendorOptions = React.useMemo(() => vendors.map(v => ({
        label: v.vendor_name,
        value: v.vendor_id
    })), [vendors]);

    const categoryOptions = React.useMemo(() => categories.map(cat => ({
        label: cat.category_name,
        value: cat.category_id
    })), [categories]);

    const productOptions = React.useMemo(() => products.map(prod => ({
        label: prod.product_name,
        value: prod.product_id
    })), [products]);

    const variantOptions = React.useMemo(() => variants.map(v => ({
        label: v.product_variant_name,
        value: v.variant_id
    })), [variants]);

    return (
        <BottomModal
            visible={visible}
            onHide={onHide}
            title={c.filter || "Filter"}
            onSubmit={formik.handleSubmit}
            onCancel={() => {
                formik.resetForm();
                setPaginationField({
                    ...paginationField,
                    category_id: null,
                    product_id: null,
                    variantId: null,
                    vendorIds: [],
                    storeId: null,
                    pageIndex: 1,
                    first: 0
                });
                onHide();
            }}
        >
            <CustomDropdown
                label={c.category || "Category"}
                placeholder={c.select_category || "Select Category"}
                options={categoryOptions}
                value={formik.values.category_id}
                onSelect={(val) => {
                    formik.setFieldValue("category_id", val);
                    formik.setFieldValue("product_id", null);
                    formik.setFieldValue("variant_id", null);
                }}
                showClear={true}
            />

            <CustomDropdown
                label={c.product || "Product"}
                placeholder={c.select_product || "Select Product"}
                options={productOptions}
                value={formik.values.product_id}
                onSelect={(val) => {
                    formik.setFieldValue("product_id", val);
                    formik.setFieldValue("variant_id", null);
                }}
                showClear={true}
                disabled={!formik.values.category_id}
            />

            <CustomDropdown
                label={c.variant || "Variant"}
                placeholder={c.select_variant || "Select Variant"}
                options={variantOptions}
                value={formik.values.variant_id}
                onSelect={(val) => formik.setFieldValue("variant_id", val)}
                showClear={true}
                disabled={!formik.values.product_id}
            />

            <CustomDropdown
                label={t.vendor || "Vendor"}
                placeholder={t.select_vendor || "Select Vendor"}
                options={vendorOptions}
                value={formik.values.vendor_id}
                onSelect={(val) => formik.setFieldValue("vendor_id", val)}
                showClear={true}
            />

            <CustomDropdown
                label={t.store || "Store"}
                placeholder={t.select_store || "Select Store"}
                options={storeOptions}
                value={formik.values.store_id}
                onSelect={(val) => formik.setFieldValue("store_id", val)}
                showClear={true}
            />
        </BottomModal>
    );
};

const styles = StyleSheet.create({
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F1F5F9',
        borderRadius: 8,
        paddingHorizontal: 12,
        height: 44,
        marginBottom: 16,
    },
    searchInput: {
        flex: 1,
        marginLeft: 8,
        fontSize: 14,
        color: '#1E293B',
    },
});

export default StockFilterModal;
