const request = require('supertest');
const app = require('../../app');
const Produk = require('../../models/produkModel');
const { mockProductList, mockProduct, validNewProduct } = require('../fixtures/products');

describe('Integration Test: Products API (/api/produk & /api/status)', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    describe('GET /api/status', () => {
        it('mengembalikan status server 200 dan informasi sistem', async () => {
            const res = await request(app).get('/api/status');

            expect(res.status).toBe(200);
            expect(res.body).toHaveProperty('status', 'ok');
            expect(res.body).toHaveProperty('aplikasi', 'Laundry Syah Jehan');
            expect(res.body).toHaveProperty('uptimeDetik');
            expect(res.body).toHaveProperty('waktuServer');
        });
    });

    describe('GET /api/produk', () => {
        it('mengembalikan status 200 dan daftar layanan produk', async () => {
            vi.spyOn(Produk, 'getAll').mockResolvedValue(mockProductList);

            const res = await request(app).get('/api/produk');

            expect(res.status).toBe(200);
            expect(res.body).toHaveProperty('status', 'success');
            expect(res.body).toHaveProperty('data');
            expect(res.body.data).toHaveLength(mockProductList.length);
        });

        it('mengembalikan status 500 jika database mengalami gangguan', async () => {
            vi.spyOn(Produk, 'getAll').mockRejectedValue(new Error('Koneksi terputus'));

            const res = await request(app).get('/api/produk');

            expect(res.status).toBe(500);
            expect(res.body).toHaveProperty('status', 'error');
        });
    });

    describe('GET /api/produk/:id', () => {
        it('mengembalikan 400 jika ID yang dikirim bukan format angka valid', async () => {
            const res = await request(app).get('/api/produk/abc');

            expect(res.status).toBe(400);
            expect(res.body.message).toBe('ID tidak valid.');
        });

        it('mengembalikan 404 jika produk dengan ID tersebut tidak ditemukan', async () => {
            vi.spyOn(Produk, 'getById').mockResolvedValue(null);

            const res = await request(app).get('/api/produk/999');

            expect(res.status).toBe(404);
            expect(res.body.message).toBe('Produk tidak ditemukan.');
        });

        it('mengembalikan 200 dan data produk jika ID ditemukan', async () => {
            vi.spyOn(Produk, 'getById').mockResolvedValue(mockProduct);

            const res = await request(app).get('/api/produk/1');

            expect(res.status).toBe(200);
            expect(res.body.status).toBe('success');
            expect(res.body.data.nama).toBe(mockProduct.nama);
        });
    });

    describe('POST /api/produk', () => {
        it('mengembalikan 400 jika body request kosong atau nama tidak diisi', async () => {
            const res = await request(app)
                .post('/api/produk')
                .send({ harga: 10000 });

            expect(res.status).toBe(400);
            expect(res.body.status).toBe('error');
            expect(res.body.message).toContain('Nama layanan wajib diisi');
        });

        it('mengembalikan 400 jika harga bernilai negatif', async () => {
            const res = await request(app)
                .post('/api/produk')
                .send({ nama: 'Cuci Selimut', harga: -5000 });

            expect(res.status).toBe(400);
            expect(res.body.status).toBe('error');
        });

        it('mengembalikan 201 dan data yang dibuat jika payload valid', async () => {
            const createdData = { id: 10, ...validNewProduct };
            vi.spyOn(Produk, 'create').mockResolvedValue(createdData);

            const res = await request(app)
                .post('/api/produk')
                .send(validNewProduct);

            expect(res.status).toBe(201);
            expect(res.body.status).toBe('success');
            expect(res.body.data.nama).toBe(validNewProduct.nama);
        });
    });

    describe('PUT /api/produk/:id', () => {
        it('mengembalikan 400 jika ID tidak valid pada pembaruan', async () => {
            const res = await request(app)
                .put('/api/produk/tidak-ada')
                .send({ nama: 'Update', harga: 10000 });

            expect(res.status).toBe(400);
        });

        it('mengembalikan 404 jika produk tidak ditemukan saat diupdate', async () => {
            vi.spyOn(Produk, 'update').mockResolvedValue(null);

            const res = await request(app)
                .put('/api/produk/999')
                .send({ nama: 'Cuci Gorden', harga: 20000 });

            expect(res.status).toBe(404);
        });

        it('mengembalikan 200 dan data baru saat berhasil diperbarui', async () => {
            const updated = { id: 1, nama: 'Cuci Gorden Bersih', harga: 25000 };
            vi.spyOn(Produk, 'update').mockResolvedValue(updated);

            const res = await request(app)
                .put('/api/produk/1')
                .send({ nama: 'Cuci Gorden Bersih', harga: 25000 });

            expect(res.status).toBe(200);
            expect(res.body.status).toBe('success');
            expect(res.body.data.nama).toBe('Cuci Gorden Bersih');
        });
    });

    describe('DELETE /api/produk/:id', () => {
        it('mengembalikan 404 jika produk yang akan dihapus tidak ada', async () => {
            vi.spyOn(Produk, 'remove').mockResolvedValue(false);

            const res = await request(app).delete('/api/produk/999');

            expect(res.status).toBe(404);
            expect(res.body.message).toBe('Produk tidak ditemukan.');
        });

        it('mengembalikan 200 jika produk berhasil dihapus', async () => {
            vi.spyOn(Produk, 'remove').mockResolvedValue(true);

            const res = await request(app).delete('/api/produk/1');

            expect(res.status).toBe(200);
            expect(res.body.message).toBe('Produk berhasil dihapus.');
        });
    });
});
