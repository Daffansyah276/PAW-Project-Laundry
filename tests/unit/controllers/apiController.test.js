const Produk = require('../../../models/produkModel');
const apiController = require('../../../controllers/apiController');
const { mockProductList, mockProduct, validNewProduct } = require('../../fixtures/products');

describe('Controller: apiController', () => {
    let req, res;

    beforeEach(() => {
        vi.restoreAllMocks();
        req = {
            params: {},
            body: {}
        };
        res = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn().mockReturnThis()
        };
    });

    describe('getStatus', () => {
        it('mengembalikan status server ok dengan metadata', () => {
            apiController.getStatus(req, res);
            expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
                status: 'ok',
                aplikasi: 'Laundry Syah Jehan',
            }));
        });
    });

    describe('getProduk', () => {
        it('mengembalikan status 200 dan daftar produk', async () => {
            vi.spyOn(Produk, 'getAll').mockResolvedValue(mockProductList);

            await apiController.getProduk(req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                status: 'success',
                message: 'Data produk berhasil diambil.',
                data: mockProductList
            });
        });

        it('mengembalikan status 500 jika terjadi error database', async () => {
            vi.spyOn(Produk, 'getAll').mockRejectedValue(new Error('Database error'));

            await apiController.getProduk(req, res);

            expect(res.status).toHaveBeenCalledWith(500);
            expect(res.json).toHaveBeenCalledWith({
                status: 'error',
                message: 'Terjadi kesalahan pada server.'
            });
        });
    });

    describe('getProdukById', () => {
        it('mengembalikan status 400 jika ID tidak valid', async () => {
            req.params.id = 'invalid-id';

            await apiController.getProdukById(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                status: 'error',
                message: 'ID tidak valid.'
            });
        });

        it('mengembalikan status 404 jika produk tidak ditemukan', async () => {
            req.params.id = '999';
            vi.spyOn(Produk, 'getById').mockResolvedValue(null);

            await apiController.getProdukById(req, res);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({
                status: 'error',
                message: 'Produk tidak ditemukan.'
            });
        });

        it('mengembalikan status 200 beserta detail produk jika ditemukan', async () => {
            req.params.id = '1';
            vi.spyOn(Produk, 'getById').mockResolvedValue(mockProduct);

            await apiController.getProdukById(req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                status: 'success',
                message: 'Detail produk berhasil diambil.',
                data: mockProduct
            });
        });
    });

    describe('createProduk', () => {
        it('mengembalikan status 400 jika validasi payload gagal', async () => {
            req.body = { nama: '', harga: -100 };

            await apiController.createProduk(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
                status: 'error'
            }));
        });

        it('mengembalikan status 201 dan produk baru jika input valid', async () => {
            req.body = validNewProduct;
            const created = { id: 3, ...validNewProduct };
            vi.spyOn(Produk, 'create').mockResolvedValue(created);

            await apiController.createProduk(req, res);

            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.json).toHaveBeenCalledWith({
                status: 'success',
                message: 'Produk berhasil ditambahkan.',
                data: created
            });
        });
    });

    describe('updateProduk', () => {
        it('mengembalikan status 400 jika id tidak valid', async () => {
            req.params.id = 'abc';
            await apiController.updateProduk(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('mengembalikan status 404 jika produk yang diupdate tidak ada', async () => {
            req.params.id = '999';
            req.body = { nama: 'Layanan Baru', harga: 15000 };
            vi.spyOn(Produk, 'update').mockResolvedValue(null);

            await apiController.updateProduk(req, res);
            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('mengembalikan status 200 saat berhasil memperbarui produk', async () => {
            req.params.id = '1';
            req.body = { nama: 'Layanan Baru', harga: 15000 };
            const updated = { id: 1, nama: 'Layanan Baru', harga: 15000, kategori: 'Layanan Kiloan', stok: 'Tersedia', deskripsi: '' };
            vi.spyOn(Produk, 'update').mockResolvedValue(updated);

            await apiController.updateProduk(req, res);
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                status: 'success',
                message: 'Produk berhasil diperbarui.',
                data: updated
            });
        });
    });

    describe('deleteProduk', () => {
        it('mengembalikan status 400 jika ID tidak valid', async () => {
            req.params.id = '0';
            await apiController.deleteProduk(req, res);
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('mengembalikan status 404 jika produk tidak ditemukan untuk dihapus', async () => {
            req.params.id = '999';
            vi.spyOn(Produk, 'remove').mockResolvedValue(false);

            await apiController.deleteProduk(req, res);
            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('mengembalikan status 200 jika produk berhasil dihapus', async () => {
            req.params.id = '1';
            vi.spyOn(Produk, 'remove').mockResolvedValue(true);

            await apiController.deleteProduk(req, res);
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                status: 'success',
                message: 'Produk berhasil dihapus.'
            });
        });
    });
});
