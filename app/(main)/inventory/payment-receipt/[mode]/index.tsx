import { useLocalSearchParams } from "expo-router";
import NewPaymentReceiptScreen from "@/src/screens/payment_receipt/NewPaymentReceiptScreen";

export default function AddPaymentReceipt() {
    const params = useLocalSearchParams();
    const mode = params.mode as string;
    return <NewPaymentReceiptScreen mode={mode} />;
}
