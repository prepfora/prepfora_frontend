"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import PaywallModal from "./paywallModal";

interface PaywallContextValue {
    openPaywall: (reason?: string, onUpgradeSuccess?: () => void) => void;
    closePaywall: () => void;
}

const PaywallContext = createContext<PaywallContextValue>({
    openPaywall: () => {},
    closePaywall: () => {},
});

export function PaywallProvider({ children }: { children: React.ReactNode }) {
    const [isOpen, setIsOpen] = useState(false);
    const [reason, setReason] = useState<string | undefined>(undefined);
    const [onSuccessCb, setOnSuccessCb] = useState<(() => void) | undefined>(undefined);

    const openPaywall = useCallback((msg?: string, onUpgradeSuccess?: () => void) => {
        if (process.env.NEXT_PUBLIC_ENABLE_PAYWALL === "false") return;
        setReason(msg);
        setOnSuccessCb(() => onUpgradeSuccess);
        setIsOpen(true);
    }, []);

    const closePaywall = useCallback(() => {
        setIsOpen(false);
    }, []);

    return (
        <PaywallContext.Provider value={{ openPaywall, closePaywall }}>
            {children}
            <PaywallModal
                isOpen={isOpen}
                onClose={closePaywall}
                reason={reason}
                onUpgradeSuccess={onSuccessCb}
            />
        </PaywallContext.Provider>
    );
}

export function usePaywall() {
    return useContext(PaywallContext);
}
