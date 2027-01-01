import { JWT } from 'google-auth-library';
import * as XLSX from 'xlsx';
import { parse, login, scope } from './parse.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const dec = h => decodeURIComponent(req.headers[h] || '');
    const who = login(dec('x-user'), dec('x-password'), JSON.parse(process.env.USERS || '{}'), process.env.DASHBOARD_PASSWORD);
    if (!who) return res.status(401).json({ error: 'Nama atau password salah' });
    const sa = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT);
    const auth = new JWT({ email: sa.client_email, key: sa.private_key,
      scopes: ['https://www.googleapis.com/auth/drive.readonly'] });
    const url = `https://www.googleapis.com/drive/v3/files/${process.env.DRIVE_FILE_ID}`;
    const meta = (await auth.request({ url: url + '?fields=mimeType,modifiedTime&supportsAllDrives=true' })).data;
    const native = meta.mimeType === 'application/vnd.google-apps.spreadsheet';
    const file = await auth.request({ responseType: 'arraybuffer', url: native
      ? url + '/export?mimeType=application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      : url + '?alt=media&supportsAllDrives=true' });
    res.status(200).json({ ...scope(parse(XLSX, Buffer.from(file.data)), who), updated: meta.modifiedTime });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
}
