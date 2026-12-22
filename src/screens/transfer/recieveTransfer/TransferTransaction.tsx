import React, { useCallback, useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { useDispatch, useSelector } from "react-redux";
import { AppText as Text } from "@components/AppText";
import CommonDataTable from "@components/CommonDataTable";
import CommonCard from "@components/CommonCard";
import { Utils } from "@services";
import { AppDispatch, currentScreenLangData } from "@store";
import {
    get_transfer_transfer,
    get_transfer_transfer_loading,
    get_transfer_transfer_records,
    getTransferTransactionList
} from "../transferSlice";
import { DEFAULT_PAGINATION, GRID_NAMES } from "@constants/common-constants";
import { theme } from "@theme";
interface TransferTransactionProps {
    transfer_id: string;
}

const TransferTransaction: React.FC<TransferTransactionProps> = ({ transfer_id }) => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData("transfer")) as any;
    const c = useSelector(currentScreenLangData("common")) as any;

    const transactionData = useSelector(get_transfer_transfer);
    const totalRecords = useSelector(get_transfer_transfer_records);
    const loading = useSelector(get_transfer_transfer_loading);

    const [pagination, setPagination] = useState({
        ...DEFAULT_PAGINATION,
        transfer_id: transfer_id as string
    });

    const loadData = useCallback(() => {
        if (transfer_id) {
            dispatch(getTransferTransactionList(pagination));
        }
    }, [dispatch, transfer_id, pagination]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handlePageChange = (page: number) => {
        setPagination((prev) => ({ ...prev, pageIndex: page, first: (page - 1) * prev.pageSize }));
    };

    const columns = useMemo(() => [
        {
            field: "variant_name",
            header: t.product_name,
            isTitle: true,
            body: (row: any) => (
                <View>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: theme.colors.onSurface }}>{row.variant_name}</Text>
                    <Text style={{ fontSize: 12, color: '#64748B' }}>({row.hsn_code || '-'})</Text>
                </View>
            )
        },
        {
            field: "purchase_price",
            header: t.price,
            body: (rowData: any) => (
                <Text style={{ color: theme.colors.primary, fontWeight: '700' }}>
                    {Utils.RupeesDisplay(rowData.purchase_price || 0.00)}
                </Text>
            )
        },
        {
            header: t.from_store,
            field: "from_qty",
            body: (rowData: any) => {
                if (rowData.from_qty > 0) {
                    return (
                        <Text style={{ color: theme.colors.error, fontWeight: '700' }}>
                            - {Utils.QUANTITY_DECIMAL(rowData.from_qty)} {rowData.base_uom_code}
                        </Text>
                    );
                }
                return <Text style={{ color: '#64748B' }}>-</Text>;
            },
        },
        {
            header: t.to_store,
            field: "to_qty",
            body: (rowData: any) => {
                if (rowData.to_qty > 0) {
                    return (
                        <Text style={{ color: '#4CAF50', fontWeight: '700' }}>
                            + {Utils.QUANTITY_DECIMAL(rowData.to_qty)} {rowData.base_uom_code}
                        </Text>
                    );
                }
                return <Text style={{ color: '#64748B' }}>-</Text>;
            },
        },
        {
            field: "created_on",
            header: t.created_at,
            body: (rowData: any) => <Text style={{ color: '#475569' }}>{Utils.DateFormate(rowData?.created_on)}</Text>
        },
        {
            field: "created_name",
            header: t.created_by,
            body: (rowData: any) => <Text style={{ color: '#475569' }}>{rowData.created_name}</Text>
        },
    ], [t, theme]);



    return (
        <CommonDataTable
            data={transactionData}
            totalRecords={totalRecords}
            loading={loading}
            gridColumns={columns}
            pagination={pagination}
            onPageChange={handlePageChange}
            refreshing={loading}
            onRefresh={loadData}
            isSelectable={false}
            showNewButton={false}
            renderCard={(item, index) => {
                const fields = [
                    { label: t.price || 'Price', value: Utils.RupeesDisplay(item.purchase_price || 0.00) },
                    {
                        label: t.from_store || 'From Store',
                        value: item.from_qty > 0 ? (
                            <Text style={{ color: theme.colors.error, fontWeight: '700' }}>
                                - {Utils.QUANTITY_DECIMAL(item.from_qty)} {item.base_uom_code}
                            </Text>
                        ) : <Text style={{ color: '#64748B' }}>-</Text>
                    },
                    {
                        label: t.to_store || 'To Store',
                        value: item.to_qty > 0 ? (
                            <Text style={{ color: '#4CAF50', fontWeight: '700' }}>
                                + {Utils.QUANTITY_DECIMAL(item.to_qty)} {item.base_uom_code}
                            </Text>
                        ) : <Text style={{ color: '#64748B' }}>-</Text>
                    },
                    { label: t.created_at || 'Created At', value: Utils.DateFormate(item?.created_on) },
                    { label: t.created_by || 'Created By', value: item.created_name || '—' }
                ];

                return (
                    <CommonCard
                        title={item.variant_name}
                        subtitle={item.hsn_code ? `(${item.hsn_code})` : undefined}
                        fields={fields}
                        style={{ marginHorizontal: 16 }}
                    />
                );
            }}
        />
    );
};

export default TransferTransaction;