# Dashboard Penjualan: cara menjalankan

## 1. Google Drive
Upload DSR_Area_1_2026.xlsx ke Drive. Ambil ID dari link: .../d/INI_ID/view (atau /edit).

## 2. Google Cloud
1. Buka https://console.cloud.google.com > New Project.
2. APIs & Services > Library > cari "Google Drive API" > Enable.
3. IAM & Admin > Service Accounts > Create service account (tanpa role) > Done.
4. Klik akun itu > Keys > Add key > Create new key > JSON. File terunduh; RAHASIA, jangan masuk GitHub.
5. Di Drive: klik kanan file > Share > masukkan email service account (...iam.gserviceaccount.com) sebagai Viewer.

Jika pembuatan key diblokir, akun kantor Anda membatasinya: minta admin, atau pakai project di akun pribadi.

## 3. GitHub
1. https://github.com > New repository > **Private**.
2. "uploading an existing file" > ekstrak zip, lalu drag SEMUA isinya (termasuk folder api) > Commit.
Jangan upload file JSON key atau file Excel.

## 4. Vercel
1. https://vercel.com > login dengan GitHub > Add New > Project > Import repo. Framework: Other.
2. Environment Variables:
   - GOOGLE_SERVICE_ACCOUNT = seluruh isi file JSON key
   - DRIVE_FILE_ID = ID dari langkah 1
   - DASHBOARD_PASSWORD = password pilihan Anda (pakai yang panjang)
3. Deploy. Buka link https://nama-project.vercel.app, masukkan password.

Paket gratis (Hobby) Vercel untuk pemakaian non-komersial; untuk bisnis gunakan Pro.

## 5. Update data
Edit file yang SAMA di Drive. Excel .xlsx: edit langsung di Drive/Google Sheets, atau Manage versions > Upload new version (jangan upload sebagai file baru, ID berubah).
Dashboard memuat ulang tiap 60 detik (atau refresh).

## Jika error
- File not found: file belum di-share ke service account, atau ID salah.
- Sheet/Kolom tidak ditemukan: nama sheet atau judul kolom berubah.
- Setelah mengubah Environment Variables, lakukan Redeploy.

## Catatan perhitungan
- Transaksi = jumlah Cust PO Number unik bila kolom itu ada; jika tidak ada, 1 baris berpenjualan = 1 transaksi.
- Qty = Qty SO, atau QTY TRX. Amount = Total Net Sales, atau AMOUNT TRX.
- Target toko yang kosong di sheet Target = target PIC dibagi jumlah tokonya.
