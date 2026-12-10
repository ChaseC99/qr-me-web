export type WebsiteUrl = { url: string; error: string | null };

const invalidUrl = 'Enter a complete website address, like example.com.';

function websiteCandidate(input: string): string {
    const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(input);
    const hasPort = /^(?:localhost|[^/?#:]+\.[^/?#:]+):\d+(?:[/?#]|$)/i.test(input);
    return input.startsWith('//') ? `https:${input}`
        : !hasScheme || hasPort ? `https://${input}` : input;
}

// Keep the preview moving as the user types, even before the address is ready
// to export. Incomplete HTTP(S) prefixes and hostnames are valid QR content.
export function websiteDraftUrl(value: string): string {
    const input = value.trim();
    if (!input || /[\u0000-\u001f\u007f\\]/.test(input)) return '';
    // Leave h → http(s):// alone while the user is entering the scheme.
    if (['http://', 'https://'].some(scheme => scheme.startsWith(input.toLowerCase()))) return input;
    const candidate = websiteCandidate(input);
    return /^https?:/i.test(candidate) ? candidate : '';
}

export function websiteUrl(value: string): WebsiteUrl {
    const input = value.trim();
    if (!input) return { url: '', error: null };
    // URL() repairs some malformed input. Reject controls and backslashes rather
    // than silently changing the destination the user pasted.
    if (/[\u0000-\u001f\u007f\\]/.test(input)) return { url: '', error: invalidUrl };

    const candidate = websiteCandidate(input);
    if (!/^https?:\/\//i.test(candidate)) {
        return { url: '', error: 'Use a website address starting with https:// or http://.' };
    }

    try {
        const url = new URL(candidate);
        // Require an explicit host: do not accept URL()'s repair of https:///host.
        if (!/^https?:\/\/[^/]/i.test(candidate)) return { url: '', error: invalidUrl };
        if (url.username || url.password) {
            return { url: '', error: 'Use a website address without a username or password.' };
        }
        const host = url.hostname.replace(/\.$/, '');
        const isDomain = host.length <= 253 && host.includes('.') && host.split('.').every(label =>
            label.length <= 63 && /^[a-z\d](?:[a-z\d-]*[a-z\d])?$/i.test(label));
        const isIpv6 = host.startsWith('[') && host.endsWith(']');
        if (!isDomain && host !== 'localhost' && !isIpv6) return { url: '', error: invalidUrl };
        // URL.href inserts a root slash even when no path was entered. Preserve
        // the user's choice while keeping the rest of the URL normalization.
        const hasExplicitPath = /^https?:\/\/[^/?#]+\//i.test(candidate);
        const href = hasExplicitPath ? url.href : url.href.replace(/^(https?:\/\/[^/?#]+)\//, '$1');
        return { url: href, error: null };
    } catch {
        return { url: '', error: invalidUrl };
    }
}
