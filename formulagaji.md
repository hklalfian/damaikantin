# Formula Gaji - DAMAI KANTIN GROUP

Dokumen ini menjelaskan rumus yang digunakan dalam perhitungan gaji karyawan beserta sumber datanya pada sistem ini.

## Rumus Dasar

```text
Rate Harian        = Gaji Pokok / Jumlah Hari dalam Bulan Berjalan

Potongan Absensi   = Rate Harian × Jumlah Hari Tidak Hadir pada bulan tersebut

Sisa Gaji [Nama Bulan] = Gaji Pokok - Potongan Absensi - Potongan Pinjaman (cicilan bulan berjalan) + Bonus
```

**Catatan:**
- **Jumlah hari dalam bulan berjalan** menggunakan jumlah hari pada kalender aktual (misalnya: Februari bisa 28 atau 29 hari, sedangkan bulan lainnya 30 atau 31 hari).
- **[Nama Bulan]** bersifat dinamis, menyesuaikan bulan yang dipilih saat Slip Gaji diakses.

## Sumber Data
Berdasarkan struktur database yang ada (Prisma schema), data diambil dari sumber berikut:
1. **Gaji Pokok:** Diambil dari field `salary` pada tabel `Employee`.
2. **Jumlah Hari Tidak Hadir:** Diambil dengan menghitung total record pada tabel `Attendance` untuk karyawan terkait di bulan yang dipilih, dengan `AttendanceStatus` = `ABSENT`. *(Status `LEAVE` dan `SICK` tidak dihitung sebagai absen tanpa keterangan / potongan gaji)*.
3. **Potongan Pinjaman:** Diambil dari field `installmentAmount` pada tabel `EmployeeLoan` yang berstatus `ACTIVE` atau `PARTIALLY_PAID` untuk karyawan terkait. (Merupakan cicilan setiap bulan).
4. **Bonus:** Diambil dari field `bonus` pada tabel `Employee`.

## Contoh Perhitungan

Misalkan untuk bulan **Januari 2026** (31 hari), Budi (Gaji: Rp 3.100.000) pada bulan tersebut tidak hadir (ABSENT) sebanyak 2 hari, punya tanggungan pinjaman dengan cicilan bulan berjalan Rp 200.000, serta memiliki bonus Rp 500.000.

1. **Rate Harian:**
   Rp 3.100.000 / 31 = Rp 100.000 / hari
2. **Potongan Absensi:**
   Rp 100.000 × 2 = Rp 200.000
3. **Sisa Gaji Januari 2026:**
   Rp 3.100.000 - Rp 200.000 - Rp 200.000 (cicilan) + Rp 500.000 (bonus)
   **Total:** Rp 3.200.000
