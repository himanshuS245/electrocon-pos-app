import { useDispatch } from "react-redux";
import { ConvertCartToSO } from "./cartSlice";
import { InquiryToSo } from "../enquiry/enquirySlice";
import { AppDispatch } from "@/src/store";
import { useRouter } from "expo-router";
import { ROUTES } from "../../constants/route-constants";
import useAllowNegativeStock from "@/src/hooks/useAllowNegativeStock";

export interface ConfirmConfig {
    visible: boolean;
    message: string;
    onConfirm: () => void;
    onCancel: () => void;
    forceItems?: any[];
}

interface UseCartProps {
    showToast: (config: { text1: string, type: 'success' | 'error' | 'info' }) => void;
    setConfirmConfig: React.Dispatch<React.SetStateAction<ConfirmConfig>>;
    setSoVisible?: (visible: boolean) => void;
    setSubmitLoading: (loading: boolean) => void;
}

export const useCart = ({ showToast, setConfirmConfig, setSoVisible, setSubmitLoading }: UseCartProps) => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const allowNegativeStock = useAllowNegativeStock();

    const soConvertFromCart = async (data: any, cart_id: any) => {
        setSubmitLoading(true);
        let res = await dispatch(ConvertCartToSO({ cart_id, data }));
        if (ConvertCartToSO.fulfilled.match(res)) {
            let status = res?.payload?.data?.tempStatus;
            let lowStockItems = res?.payload?.data?.lowStockItems;
            let so_id = res?.payload?.data?.so_id;

            if (status && status == "1") {
                setSoVisible?.(false);
                setSubmitLoading(false);
                setConfirmConfig({
                    visible: true,
                    message: "There is no item available. Are you sure you want to convert to SO?",
                    onConfirm: () => {
                        handleConvertForce(data, cart_id, true);
                        setConfirmConfig((prev: any) => ({ ...prev, visible: false }));
                    },
                    onCancel: () => setConfirmConfig((prev: any) => ({ ...prev, visible: false })),
                    forceItems: []
                });
                return;
            }

            if (status && status == "2") {
                setSubmitLoading(false);
                setSoVisible?.(false);
                setConfirmConfig({
                    visible: true,
                    message: "Are you sure you want to convert to SO?",
                    forceItems: lowStockItems,
                    onConfirm: () => {
                        handleConvertForce(data, cart_id, true);
                        setConfirmConfig((prev: any) => ({ ...prev, visible: false }));
                    },
                    onCancel: () => setConfirmConfig((prev: any) => ({ ...prev, visible: false })),
                });
                return;
            }

            showToast({ type: 'success', text1: "Cart Converted to SO Successfully" });
            setSoVisible?.(false);
            setSubmitLoading(false);
            // Navigate to Sales Order list or specific SO
            router.replace({ pathname: ROUTES.MAIN.SALES as any });
        }
        else {
            showToast({ type: 'error', text1: res.payload as string || "Failed to convert Cart" });
            setSoVisible?.(false);
            setSubmitLoading(false);
        }
    }

    const soConvertFromInquiry = async (data: any, inq_id: any) => {
        setSubmitLoading(true);
        let res = await dispatch(InquiryToSo({ inq_id, data }));
        if (InquiryToSo.fulfilled.match(res)) {
            let status = res?.payload?.data?.tempStatus;
            let lowStockItems = res?.payload?.data?.lowStockItems;
            let so_id = res?.payload?.data?.so_id;

            if (status && status == "1") {
                setSoVisible?.(false);
                setSubmitLoading(false);
                setConfirmConfig({
                    visible: true,
                    message: "There is no item available. Are you sure you want to convert to SO?",
                    onConfirm: () => {
                        handleConvertForce(data, inq_id, false);
                        setConfirmConfig((prev: any) => ({ ...prev, visible: false }));
                    },
                    onCancel: () => setConfirmConfig((prev: any) => ({ ...prev, visible: false })),
                    forceItems: []
                });
                return;
            }

            if (status && status == "2") {
                setSubmitLoading(false);
                setSoVisible?.(false);
                setConfirmConfig({
                    visible: true,
                    message: "Are you sure you want to convert to SO?",
                    forceItems: lowStockItems,
                    onConfirm: () => {
                        handleConvertForce(data, inq_id, false);
                        setConfirmConfig((prev: any) => ({ ...prev, visible: false }));
                    },
                    onCancel: () => setConfirmConfig((prev: any) => ({ ...prev, visible: false })),
                });
                return;
            }

            showToast({ type: 'success', text1: "Enquiry Converted to SO Successfully" });
            setSoVisible?.(false);
            setSubmitLoading(false);
            // Navigate to Sales Order list or specific SO
            router.replace({ pathname: ROUTES.MAIN.SALES as any });
        }
        else {
            showToast({ type: 'error', text1: res.payload as string || "Failed to convert Enquiry" });
            setSoVisible?.(false);
            setSubmitLoading(false);
        }
    }

    const onSoCreate = async (data: any, id: any, flag: boolean) => {
        data.validate = true;
        // flag true means so create from cart, false means so create from inquiry
        flag ? soConvertFromCart(data, id) : soConvertFromInquiry(data, id);
    }

    const handleConvertForce = async (data: any, id: any, flag: boolean) => {
        data.validate = false;
        flag ? soConvertFromCart(data, id) : soConvertFromInquiry(data, id);
    }

    return {
        onSoCreate
    };
};
