import { useId, type HTMLInputTypeAttribute, type InputHTMLAttributes } from 'react';

export default function QrInput({ label, value, onChange, placeholder, type = 'text', inputMode, multiline = false, min, max }: {
    label: string; value: string; onChange: (value: string) => void; placeholder?: string;
    type?: HTMLInputTypeAttribute; inputMode?: InputHTMLAttributes<HTMLInputElement>['inputMode']; multiline?: boolean;
    min?: string | number; max?: string | number;
}) {
    const labelId = useId();
    return <div className={`cq-field${multiline ? ' cq-multiline' : ''}`}>
        <label>
            <span className="cq-field-label" id={labelId}>{label}</span>
            {multiline ? <textarea aria-labelledby={labelId} value={value} placeholder={placeholder} rows={4}
                onChange={event => onChange(event.target.value)}/>
                : <input aria-labelledby={labelId} type={type} inputMode={inputMode} min={min} max={max} value={value} placeholder={placeholder} autoComplete="off"
                    onChange={event => onChange(event.target.value)}/>}
        </label>
    </div>;
}
