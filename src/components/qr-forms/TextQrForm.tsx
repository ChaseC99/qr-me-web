import QrFormFields from './QrFormFields';
import QrInput from './QrInput';

export default function TextQrForm({ value, onChange, error }: {
    value: string; onChange: (value: string) => void; error: string | null;
}) {
    return <QrFormFields error={error}>
        <QrInput label="Text" multiline value={value} placeholder="Write something to share" onChange={onChange}/>
    </QrFormFields>;
}
