import { useState } from 'react';
import { wifiSecurity, type Wifi } from '../../qr/wifi';
import QrFormFields from './QrFormFields';
import QrInput from './QrInput';

export default function WifiQrForm({ value, onChange, error }: {
    value: Wifi; onChange: (value: Wifi) => void; error: string | null;
}) {
    const [showPassword, setShowPassword] = useState(false);
    return <QrFormFields error={error}>
        <QrInput label="Network name (SSID)" value={value.ssid} onChange={ssid => onChange({ ...value, ssid })}/>
        <label className="cq-choice"><span>Security</span>
            <select value={value.security} onChange={event => onChange({ ...value, security: event.target.value as Wifi['security'] })}>
                {Object.entries(wifiSecurity).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
        </label>
        {value.security !== 'nopass' && <div className="cq-password">
            <QrInput label="Password" type={showPassword ? 'text' : 'password'} value={value.password}
                onChange={password => onChange({ ...value, password })}/>
            <button type="button" className="cq-inline-button" aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword} onClick={() => setShowPassword(show => !show)}>{showPassword ? 'Hide' : 'Show'}</button>
        </div>}
        <label className="cq-checkbox"><input type="checkbox" checked={value.hidden}
            onChange={event => onChange({ ...value, hidden: event.target.checked })}/>Hidden network</label>
    </QrFormFields>;
}
