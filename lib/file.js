import { Fault } from './server.js';
export function fileType(buf) {
  if (buf.subarray(0, 3).toString('hex') === 'ffd8ff') return ['image/jpeg', 'jpg'];
  if (buf.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return ['image/png', 'png'];
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP')
    return ['image/webp', 'webp'];
  if (buf.toString('ascii', 0, 5) === '%PDF-') return ['application/pdf', 'pdf'];
  throw new Fault('JPG, PNG, WebP 또는 PDF 파일을 선택하세요.');
}
