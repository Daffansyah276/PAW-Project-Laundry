const { parseId, validasiProduk } = require('../../../utils/validasi');

describe('Utils: validasi', () => {
    describe('parseId()', () => {
        it('mengembalikan angka jika input adalah integer positif', () => {
            expect(parseId(5)).toBe(5);
            expect(parseId('10')).toBe(10);
            expect(parseId('1')).toBe(1);
        });

        it('mengembalikan null jika input bukan integer positif', () => {
            expect(parseId(0)).toBeNull();
            expect(parseId('0')).toBeNull();
            expect(parseId(-5)).toBeNull();
            expect(parseId('-10')).toBeNull();
            expect(parseId('abc')).toBeNull();
            expect(parseId(3.14)).toBeNull();
            expect(parseId(null)).toBeNull();
            expect(parseId(undefined)).toBeNull();
            expect(parseId('')).toBeNull();
        });
    });

    describe('validasiProduk()', () => {
        it('mengembalikan error jika nama kosong atau hanya whitespace', () => {
            const hasil1 = validasiProduk({ nama: '', harga: 10000 });
            expect(hasil1).toHaveProperty('error');
            expect(hasil1.error).toContain('Nama layanan wajib diisi');

            const hasil2 = validasiProduk({ nama: '   ', harga: 10000 });
            expect(hasil2).toHaveProperty('error');
        });

        it('mengembalikan error jika harga tidak valid (bukan angka, negatif, atau desimal)', () => {
            expect(validasiProduk({ nama: 'Cuci Kilat', harga: -1000 })).toHaveProperty('error');
            expect(validasiProduk({ nama: 'Cuci Kilat', harga: 'gratis' })).toHaveProperty('error');
            expect(validasiProduk({ nama: 'Cuci Kilat', harga: 5500.5 })).toHaveProperty('error');
            expect(validasiProduk({ nama: 'Cuci Kilat' })).toHaveProperty('error');
        });

        it('mengembalikan data yang dirapikan jika input valid', () => {
            const input = {
                nama: '  Cuci Sepatu  ',
                deskripsi: '  Deep clean sepatu sneakers  ',
                kategori: '  Satuan  ',
                harga: 25000,
                stok: '  Tersedia  '
            };

            const hasil = validasiProduk(input);
            expect(hasil).toHaveProperty('data');
            expect(hasil.data.nama).toBe('Cuci Sepatu');
            expect(hasil.data.deskripsi).toBe('Deep clean sepatu sneakers');
            expect(hasil.data.kategori).toBe('Satuan');
            expect(hasil.data.harga).toBe(25000);
            expect(hasil.data.stok).toBe('Tersedia');
        });

        it('memberikan nilai default untuk kategori dan stok jika kosong', () => {
            const input = {
                nama: 'Cuci Karpet',
                harga: 50000
            };

            const hasil = validasiProduk(input);
            expect(hasil.data.kategori).toBe('Layanan Kiloan');
            expect(hasil.data.stok).toBe('Tersedia');
            expect(hasil.data.deskripsi).toBe('');
        });
    });
});
