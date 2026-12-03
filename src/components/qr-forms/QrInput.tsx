import type { HTMLInputTypeAttribute, InputHTMLAttributes } from 'react';

export default function QrInput({ label, value, onChange, placeholder, type = 'text', inputMode, multiline = false }: {
    label: string; value: string; onChange: (value: string) => void; placeholder?: string;
    type?: HTMLInputTypeAttribute; inputMode?: InputHTMLAttributes<HTMLInputElement>['inputMode']; multiline?: boolean;
}) {
    return <div className={`cq-field${multiline ? ' cq-multiline' : ''}`}>
        <label>
            <span className="cq-field-label">{label}</span>
            {multiline ? <textarea value={value} placeholder={placeholder} rows={4}
                onChange={event => onChange(event.target.value)}/>
                : <input type={type} inputMode={inputMode} value={value} placeholder={placeholder} autoComplete="off"
                    onChange={event => onChange(event.target.value)}/>}
        </label>
    </div>;
}
