import { wifiSecurity, type Wifi } from '../../qr/wifi';
import QrFormFields from './QrFormFields';
import QrInput from './QrInput';

export default function WifiQrForm({ value, onChange, error }: {
    value: Wifi; onChange: (value: Wifi) => void; error: string | null;
}) {
    return <QrFormFields error={error}>
        <QrInput label="Network name (SSID)" value={value.ssid} onChange={ssid => onChange({ ...value, ssid })}/>
        <div className="cq-wifi-credentials">
            <label className="cq-wifi-security">
                <span className="cq-field-label">Security</span>
                <select aria-label="Wi-Fi security" value={value.security}
                    onChange={event => onChange({ ...value, security: event.target.value as Wifi['security'] })}>
                    {Object.entries(wifiSecurity).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
            </label>
            {value.security !== 'nopass' && <QrInput label="Password" value={value.password}
                onChange={password => onChange({ ...value, password })}/>}
        </div>
        <label className="cq-checkbox"><input type="checkbox" checked={value.hidden}
            onChange={event => onChange({ ...value, hidden: event.target.checked })}/>Hidden network</label>
    </QrFormFields>;
}
