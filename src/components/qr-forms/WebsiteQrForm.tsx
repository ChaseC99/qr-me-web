import { useId, useState } from 'react';

export default function WebsiteQrForm({ value, onChange, error }: {
    value: string; onChange: (value: string) => void; error: string | null;
}) {
    const errorId = useId();
    const [touched, setTouched] = useState(false);
    const showError = touched && !!error;

    return <div className="cq-website-form">
        <div className={`cq-field${showError ? ' cq-field-invalid' : ''}`}>
            <label>
                <span className="cq-field-label">Website URL</span>
                <input type="text" inputMode="url" value={value} placeholder="example.com"
                    autoComplete="off" autoCapitalize="none" spellCheck={false}
                    aria-invalid={showError} aria-describedby={showError ? errorId : undefined}
                    onChange={event => onChange(event.target.value)}
                    onFocus={() => setTouched(false)} onBlur={() => setTouched(true)}/>
            </label>
        </div>
        <div aria-live="polite" aria-atomic="true">
            {showError && <p id={errorId} className="cq-field-error">{error}</p>}
        </div>
    </div>;
}
