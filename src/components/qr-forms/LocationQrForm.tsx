import type { Location } from '../../qr/location';
import QrFormFields from './QrFormFields';
import QrInput from './QrInput';

export default function LocationQrForm({ value, onChange, error }: {
    value: Location; onChange: (value: Location) => void; error: string | null;
}) {
    return <QrFormFields error={error}>
        <div className="cq-pair">
            <QrInput label="Latitude" inputMode="decimal" value={value.latitude} placeholder="40.6892"
                onChange={latitude => onChange({ ...value, latitude })}/>
            <QrInput label="Longitude" inputMode="decimal" value={value.longitude} placeholder="-74.0445"
                onChange={longitude => onChange({ ...value, longitude })}/>
        </div>
    </QrFormFields>;
}
