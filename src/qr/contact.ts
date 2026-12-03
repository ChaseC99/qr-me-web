export const contactTypes = {
    phones: ['Mobile', 'Home', 'Work', 'School', 'Other'],
    emails: ['Home', 'Work', 'School', 'Other'],
    websites: ['Homepage', 'Work', 'Blog', 'Portfolio', 'Other'],
    addresses: ['Home', 'Work', 'Other'],
} as const;

export const qrMeWebsite = { label: 'Get QR Me', url: 'https://qrme.contact/download' } as const;

export type ListKey = keyof typeof contactTypes;
export type TextListKey = Exclude<ListKey, 'addresses'>;
export type ContactEntry = { id: string; type: string; value: string };
export type PostalAddress = { street: string; city: string; state: string; postalCode: string; country: string };
export type AddressEntry = { id: string; type: string; value: PostalAddress };
export type ContactField =
    | 'first' | 'last' | 'prefix' | 'middle' | 'suffix' | 'maiden' | 'nickname'
    | 'phFirst' | 'phMiddle' | 'phLast' | 'title' | 'department' | 'company'
    | 'birthday' | 'note';
export type Contact = Record<ContactField, string> & Record<TextListKey, ContactEntry[]> & { addresses: AddressEntry[] };

export function emptyPostalAddress(): PostalAddress {
    return { street: '', city: '', state: '', postalCode: '', country: '' };
}

export function emptyContact(): Contact {
    return {
        first: '', last: '', prefix: '', middle: '', suffix: '', maiden: '', nickname: '',
        phFirst: '', phMiddle: '', phLast: '', title: '', department: '', company: '',
        birthday: '', note: '',
        phones: [{ id: 'phone-0', type: 'Mobile', value: '' }],
        emails: [{ id: 'email-0', type: 'Home', value: '' }],
        websites: [{ id: 'website-0', type: 'Homepage', value: '' }],
        addresses: [],
    };
}

export function hasContactDetails(contact: Contact): boolean {
    const { phones, emails, websites, addresses, ...fields } = contact;
    return Object.values(fields).some(value => value.trim().length > 0)
        || [phones, emails, websites].some(entries => entries.some(entry => entry.value.trim().length > 0))
        || addresses.some(entry => Object.values(entry.value).some(value => value.trim().length > 0));
}

const escapeText = (value: string) => value.replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

// Preserve URI punctuation and existing percent escapes. Encode whitespace and
// control characters so a pasted URL cannot introduce another vCard property.
const escapeUri = (value: string) => value.trim().replace(/[\u0000-\u0020\u007f\\]/g, character => encodeURIComponent(character));

export function contactVCard(contact: Contact): string {
    const lines = ['BEGIN:VCARD', 'VERSION:3.0'];
    lines.push(`N:${[contact.last, contact.first, contact.middle, contact.prefix, contact.suffix].map(escapeText).join(';')}`);
    const name = [contact.prefix, contact.first, contact.middle, contact.last, contact.suffix].filter(Boolean).join(' ');
    lines.push(`FN:${escapeText(name || contact.company)}`);
    const nameFields = {
        nickname: 'NICKNAME', maiden: 'X-MAIDENNAME', phFirst: 'X-PHONETIC-FIRST-NAME',
        phMiddle: 'X-PHONETIC-MIDDLE-NAME', phLast: 'X-PHONETIC-LAST-NAME',
    } as const;
    for (const [field, property] of Object.entries(nameFields)) {
        const value = contact[field as keyof typeof nameFields];
        if (value) lines.push(`${property}:${escapeText(value)}`);
    }
    if (contact.company || contact.department) lines.push(`ORG:${escapeText(contact.company)};${escapeText(contact.department)}`);
    if (contact.title) lines.push(`TITLE:${escapeText(contact.title)}`);
    const properties = { phones: 'TEL', emails: 'EMAIL', websites: 'URL' } as const;
    for (const key of Object.keys(properties) as TextListKey[]) {
        for (const entry of contact[key]) {
            if (!entry.value.trim()) continue;
            if (key === 'websites') {
                const label = entry.type === 'HomePage' ? 'Homepage' : entry.type;
                const type = label.replace(/[^A-Za-z ]/g, '');
                lines.push(`URL;type=${type}:${escapeUri(entry.value)}`);
                continue;
            }
            const type = entry.type.toUpperCase().replace(/[^A-Z]/g, '');
            lines.push(`${properties[key]};TYPE=${type}:${escapeText(entry.value)}`);
        }
    }
    // Keep the included website outside editable contact state.
    lines.push(`URL;type=${qrMeWebsite.label}:${qrMeWebsite.url}`);
    for (const entry of contact.addresses) {
        const { street, city, state, postalCode, country } = entry.value;
        const components = ['', '', street, city, state, postalCode, country];
        if (!components.some(value => value.trim())) continue;
        const type = entry.type.toUpperCase().replace(/[^A-Z]/g, '');
        lines.push(`ADR;TYPE=${type}:${components.map(escapeText).join(';')}`);
    }
    if (contact.birthday) lines.push(`BDAY:${contact.birthday}`);
    if (contact.note) lines.push(`NOTE:${escapeText(contact.note)}`);
    lines.push('END:VCARD');
    return lines.join('\n');
}

export function qrFileName(contact: Pick<Contact, 'first' | 'last'>): string {
    const name = [contact.first, contact.last].filter(Boolean).join('-').toLowerCase()
        .replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '');
    return `qrme-${name || 'contact'}`;
}
