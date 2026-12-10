import { wifiSecurity, type Wifi } from '../../qr/wifi';
import DropdownSelect from '../DropdownSelect';
import QrFormFields from './QrFormFields';
import QrInput from './QrInput';

const securityOptions = (Object.keys(wifiSecurity) as Wifi['security'][])
    .map(value => ({ value, label: wifiSecurity[value] }));

export default function WifiQrForm({ value, onChange, error }: {
    value: Wifi; onChange: (value: Wifi) => void; error: string | null;
}) {
    return <QrFormFields error={error}>
        <QrInput label="Network name (SSID)" value={value.ssid} onChange={ssid => onChange({ ...value, ssid })}/>
        <div className="cq-wifi-credentials">
            <div className="cq-wifi-security">
                <span className="cq-field-label">Security</span>
                <DropdownSelect label="Wi-Fi security" options={securityOptions} value={value.security}
                    onChange={security => onChange({ ...value, security })}/>
            </div>
            {value.security !== 'nopass' && <QrInput label="Password" value={value.password}
                onChange={password => onChange({ ...value, password })}/>}
        </div>
        <label className="cq-checkbox"><input type="checkbox" checked={value.hidden}
            onChange={event => onChange({ ...value, hidden: event.target.checked })}/>Hidden network</label>
    </QrFormFields>;
}
