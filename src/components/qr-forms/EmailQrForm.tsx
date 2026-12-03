import type { Email } from '../../qr/email';
import QrFormFields from './QrFormFields';
import QrInput from './QrInput';

export default function EmailQrForm({ value, onChange, error }: {
    value: Email; onChange: (value: Email) => void; error: string | null;
}) {
    return <QrFormFields error={error}>
        <QrInput label="Email address" type="email" value={value.recipient} placeholder="hello@example.com"
            onChange={recipient => onChange({ ...value, recipient })}/>
        <QrInput label="Subject (optional)" value={value.subject} onChange={subject => onChange({ ...value, subject })}/>
        <QrInput label="Message (optional)" multiline value={value.body} onChange={body => onChange({ ...value, body })}/>
    </QrFormFields>;
}
