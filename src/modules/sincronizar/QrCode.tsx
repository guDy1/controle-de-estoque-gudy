import qrcode from 'qrcode-generator';
import { useMemo } from 'react';

/** QR code em SVG, sempre preto no branco para a câmera ler também no tema escuro. */
export function QrCode({ texto, titulo }: { texto: string; titulo: string }) {
  const { lado, caminho } = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(texto);
    qr.make();
    const n = qr.getModuleCount();
    let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
    return { lado: n + 8, caminho: d };
  }, [texto]);
  return (
    <svg viewBox={`0 0 ${lado} ${lado}`} role="img" aria-label={titulo} shapeRendering="crispEdges" className="mx-auto w-full max-w-64 rounded-lg bg-white">
      <path d={caminho} fill="#000" />
    </svg>
  );
}
