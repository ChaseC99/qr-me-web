import QrFormFields from './QrFormFields';
import QrInput from './QrInput';

export default function PhoneQrForm({ value, onChange, error }: {
    value: string; onChange: (value: string) => void; error: string | null;
}) {
    return <QrFormFields error={error}>
        <QrInput label="Phone number" type="tel" value={value} placeholder="+1 415 555 0123" onChange={onChange}/>
    </QrFormFields>;
}
