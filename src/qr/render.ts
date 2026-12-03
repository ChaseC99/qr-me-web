import qrcode from 'qrcode-generator';

export type QrMatrix = boolean[][];

export function qrMatrix(payload: string): QrMatrix | null {
    // qrcode-generator defaults to Latin-1. Keep this override local to encoding
    // so other QR components retain their own encoder configuration.
    const originalEncoder = qrcode.stringToBytes;
    try {
        qrcode.stringToBytes = value => Array.from(new TextEncoder().encode(value));
        const qr = qrcode(0, 'M');
        qr.addData(payload, 'Byte');
        qr.make();
        const size = qr.getModuleCount();
        return Array.from({ length: size }, (_, row) =>
            Array.from({ length: size }, (_, column) => qr.isDark(row, column)));
    } catch {
        return null;
    } finally {
        qrcode.stringToBytes = originalEncoder;
    }
}

export function qrSvg(matrix: QrMatrix, pixels = 1024): string {
    const quietZone = 4;
    const size = matrix.length + quietZone * 2;
    let path = '';
    matrix.forEach((row, y) => row.forEach((dark, x) => {
        if (dark) path += `M${x + quietZone} ${y + quietZone}h1v1h-1z`;
    }));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${pixels}" height="${pixels}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${path}" fill="#111111"/></svg>`;
}

export function qrPng(svg: string): Promise<Blob> {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = canvas.height = 1024;
                const context = canvas.getContext('2d');
                if (!context) throw new Error('Canvas unavailable');
                context.drawImage(image, 0, 0, 1024, 1024);
                canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG unavailable')), 'image/png');
            } catch (error) { reject(error); }
        };
        image.onerror = () => reject(new Error('SVG unavailable'));
        image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    });
}

export function downloadQr(blob: Blob, filename: string): void {
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = filename;
    // Exclude the temporary download link from the site's analytics, too.
    link.className = 'ph-no-capture';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
}
