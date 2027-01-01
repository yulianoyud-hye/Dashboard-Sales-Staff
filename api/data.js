import { JWT } from 'google-auth-library';
import * as XLSX from 'xlsx';
import { parse } from './parse.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const pw = process.env.DASHBOARD_PASSWORD;
  if (!pw || req.headers['x-password'] !== encodeURIComponent(pw))
    return res.status(401).json({ error: 'Password salah' });
  try {
    const sa = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT);
    const auth = new JWT({ email: sa.client_email, key: sa.private_key,
      scopes: ['https://www.googleapis.com/auth/drive.readonly'] });
    const url = `https://www.googleapis.com/drive/v3/files/${process.env.DRIVE_FILE_ID}`;
    const meta = (await auth.request({ url: url + '?fields=mimeType,modifiedTime&supportsAllDrives=true' })).data;
    const native = meta.mimeType === 'application/vnd.google-apps.spreadsheet';
    const file = await auth.request({ responseType: 'arraybuffer', url: native
      ? url + '/export?mimeType=application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      : url + '?alt=media&supportsAllDrives=true' });
    res.status(200).json({ ...parse(XLSX, Buffer.from(file.data)), updated: meta.modifiedTime });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
}
