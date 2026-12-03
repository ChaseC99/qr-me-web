import { useEffect, useId, useRef } from 'react';
import { emailRecipientTypes, type Email, type EmailRecipient } from '../../qr/email';
import DropdownSelect from '../DropdownSelect';
import QrFormFields from './QrFormFields';
import QrInput from './QrInput';

const recipientOptions = (Object.keys(emailRecipientTypes) as EmailRecipient['type'][])
    .map(value => ({ value, label: emailRecipientTypes[value] }));

export default function EmailQrForm({ value, onChange, error }: {
    value: Email; onChange: (value: Email) => void; error: string | null;
}) {
    const idPrefix = useId();
    const nextId = useRef(1);
    const inputs = useRef(new Map<string, HTMLInputElement>());
    const pendingFocus = useRef<string | null>(null);
    useEffect(() => {
        if (pendingFocus.current) inputs.current.get(pendingFocus.current)?.focus();
        pendingFocus.current = null;
    }, [value.recipients]);

    const updateRecipient = (id: string, patch: Partial<EmailRecipient>) => onChange({
        ...value, recipients: value.recipients.map(recipient => recipient.id === id ? { ...recipient, ...patch } : recipient),
    });
    const addRecipient = () => {
        const id = `${idPrefix}-${nextId.current++}`;
        pendingFocus.current = id;
        onChange({ ...value, recipients: [...value.recipients, { id, type: 'to', address: '' }] });
    };
    const removeRecipient = (index: number) => {
        const recipients = value.recipients.filter((_, row) => row !== index);
        pendingFocus.current = recipients[Math.min(index, recipients.length - 1)].id;
        onChange({ ...value, recipients });
    };

    return <QrFormFields error={error}>
        {value.recipients.map((recipient, index) => <div className="cq-field cq-email-recipient" key={recipient.id}>
            <div className="cq-email-recipient-type">
                <DropdownSelect label={`Recipient type ${index + 1}`} options={recipientOptions} value={recipient.type}
                    onChange={type => updateRecipient(recipient.id, { type })}/>
            </div>
            <label><span className="cq-field-label">Email address</span>
                <input type="email" aria-label={`Email address ${index + 1}`} value={recipient.address} placeholder="hello@example.com"
                    autoComplete="off" autoCapitalize="none" spellCheck={false}
                    ref={input => { if (input) inputs.current.set(recipient.id, input); else inputs.current.delete(recipient.id); }}
                    onChange={event => updateRecipient(recipient.id, { address: event.target.value })}/>
            </label>
            <div className="cq-email-actions">
                {value.recipients.length > 1 && <button type="button" onClick={() => removeRecipient(index)} aria-label={`Remove email address ${index + 1}`}>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg>
                </button>}
                {index === value.recipients.length - 1 && <button type="button" onClick={addRecipient} aria-label="Add email address" title="Add email address">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
                </button>}
            </div>
        </div>)}
        <QrInput label="Subject (optional)" value={value.subject} onChange={subject => onChange({ ...value, subject })}/>
        <QrInput label="Message (optional)" multiline value={value.body} onChange={body => onChange({ ...value, body })}/>
    </QrFormFields>;
}
