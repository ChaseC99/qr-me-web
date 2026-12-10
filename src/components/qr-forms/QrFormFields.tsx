import { useId, useState, type ReactNode } from 'react';

// Drafts remain live; show validation only after the user leaves the form fields.
export default function QrFormFields({ error, children }: { error: string | null; children: ReactNode }) {
    const errorId = useId();
    const [blurred, setBlurred] = useState(false);
    const showError = blurred && !!error;
    return <div className="cq-stack" role="group" aria-describedby={showError ? errorId : undefined}
        onFocus={() => setBlurred(false)}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setBlurred(true); }}>
        {children}
        <div aria-live="polite" aria-atomic="true">
            {showError && <p id={errorId} className="cq-field-error">{error}</p>}
        </div>
    </div>;
}
