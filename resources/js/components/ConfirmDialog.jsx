import {
    createContext,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

const ConfirmContext = createContext({ confirm: async () => false });

function Confirmation({ options, onResolve }) {
    const dialogRef = useRef(null);

    useEffect(() => {
        const element = dialogRef.current;
        element.showModal();

        return () => element.close();
    }, []);

    return (
        <dialog
            ref={dialogRef}
            className="confirmation-dialog"
            aria-labelledby="confirmation-title"
            aria-describedby="confirmation-message"
            onCancel={() => onResolve(false)}
        >
            <h2 id="confirmation-title">{options.title || 'Please confirm'}</h2>
            <p id="confirmation-message">
                {options.message || 'Are you sure you want to continue?'}
            </p>
            <div className="confirmation-actions">
                <button
                    type="button"
                    className="emp-button secondary"
                    onClick={() => onResolve(false)}
                    autoFocus
                >
                    Cancel
                </button>
                <button
                    type="button"
                    className="emp-button"
                    onClick={() => onResolve(true)}
                >
                    {options.confirmText || 'Confirm'}
                </button>
            </div>
        </dialog>
    );
}

export function ConfirmProvider({ children }) {
    const [dialog, setDialog] = useState(null);
    const value = useMemo(
        () => ({
            confirm(options) {
                return new Promise((resolve) =>
                    setDialog({ ...options, resolve }),
                );
            },
        }),
        [],
    );

    return (
        <ConfirmContext.Provider value={value}>
            {children}
            {dialog && (
                <Confirmation
                    options={dialog}
                    onResolve={(answer) => {
                        dialog.resolve(answer);
                        setDialog(null);
                    }}
                />
            )}
        </ConfirmContext.Provider>
    );
}

export function useConfirm() {
    return useContext(ConfirmContext);
}

export default ConfirmProvider;
