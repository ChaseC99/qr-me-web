import type { Sms } from '../../qr/sms';
import QrFormFields from './QrFormFields';
import QrInput from './QrInput';

export default function SmsQrForm({ value, onChange, error }: {
    value: Sms; onChange: (value: Sms) => void; error: string | null;
}) {
    return <QrFormFields error={error}>
        <QrInput label="Phone number" type="tel" value={value.phone} placeholder="+1 415 555 0123"
            onChange={phone => onChange({ ...value, phone })}/>
        <QrInput label="Message (optional)" multiline value={value.message}
            onChange={message => onChange({ ...value, message })}/>
    </QrFormFields>;
}
