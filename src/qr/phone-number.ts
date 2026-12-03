export function phoneNumber(value: string): { number: string; error: string | null } {
    const number = value.trim().replace(/[ ().-]/g, '');
    const valid = /^(?:\+[1-9]\d{2,14}|\d{3,15})$/.test(number);
    return { number, error: valid ? null : 'Enter a phone number, like +1 415 555 0123.' };
}
