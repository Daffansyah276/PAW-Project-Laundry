const request = require('supertest');
const app = require('../../app');
const User = require('../../models/userModel');
const bcrypt = require('bcryptjs');
const { validRegisterData, validLoginData } = require('../fixtures/users');

describe('Integration Test: Authentication (/register, /login, /logout, protected routes)', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    describe('POST /register', () => {
        it('mengembalikan status 400 jika ada kolom yang kosong', async () => {
            const res = await request(app)
                .post('/register')
                .send({
                    nama: 'Test User',
                    email: '',
                    password: 'password123',
                });

            expect(res.status).toBe(400);
        });

        it('mengembalikan status 400 jika password kurang dari 8 karakter', async () => {
            const res = await request(app)
                .post('/register')
                .send({
                    nama: 'Test User',
                    email: 'test@example.com',
                    telepon: '08123456789',
                    password: 'short',
                    konfirmasiPassword: 'short',
                });

            expect(res.status).toBe(400);
        });

        it('mengembalikan status 400 jika konfirmasi password tidak cocok', async () => {
            const res = await request(app)
                .post('/register')
                .send({
                    nama: 'Test User',
                    email: 'test@example.com',
                    telepon: '08123456789',
                    password: 'password123',
                    konfirmasiPassword: 'password999',
                });

            expect(res.status).toBe(400);
        });

        it('mengembalikan status 409 jika email sudah terdaftar sebelumnya', async () => {
            vi.spyOn(User, 'findByEmail').mockResolvedValue({ id: 1, email: validRegisterData.email });

            const res = await request(app)
                .post('/register')
                .send(validRegisterData);

            expect(res.status).toBe(409);
        });

        it('mengarahkan (302) ke / jika registrasi berhasil', async () => {
            vi.spyOn(User, 'findByEmail').mockResolvedValue(null);
            vi.spyOn(User.User, 'create').mockResolvedValue({
                id: 5,
                nama: validRegisterData.nama,
                email: validRegisterData.email,
                role: 'customer'
            });

            const res = await request(app)
                .post('/register')
                .send(validRegisterData);

            expect(res.status).toBe(302);
            expect(res.headers.location).toBe('/');
        });
    });

    describe('POST /login', () => {
        it('mengembalikan 400 jika email atau password kosong', async () => {
            const res = await request(app)
                .post('/login')
                .send({ email: '' });

            expect(res.status).toBe(400);
        });

        it('mengembalikan 401 jika email tidak ditemukan di database', async () => {
            vi.spyOn(User, 'findByEmail').mockResolvedValue(null);

            const res = await request(app)
                .post('/login')
                .send(validLoginData);

            expect(res.status).toBe(401);
        });

        it('mengembalikan 401 jika kata sandi salah', async () => {
            vi.spyOn(User, 'findByEmail').mockResolvedValue({
                id: 1,
                email: validLoginData.email,
                passwordHash: await bcrypt.hash('different-password', 10)
            });

            const res = await request(app)
                .post('/login')
                .send(validLoginData);

            expect(res.status).toBe(401);
        });

        it('mengarahkan (302) ke / jika email dan password benar', async () => {
            const passwordHash = await bcrypt.hash(validLoginData.password, 10);
            vi.spyOn(User, 'findByEmail').mockResolvedValue({
                id: 1,
                nama: 'Customer Test',
                email: validLoginData.email,
                role: 'customer',
                passwordHash
            });

            const res = await request(app)
                .post('/login')
                .send(validLoginData);

            expect(res.status).toBe(302);
            expect(res.headers.location).toBe('/');
        });
    });

    describe('Halaman Publik & UI Views', () => {
        it('merender halaman utama GET /', async () => {
            const Produk = require('../../models/produkModel');
            vi.spyOn(Produk, 'getAll').mockResolvedValue([]);
            const res = await request(app).get('/');
            expect(res.status).toBe(200);
        });

        it('merender halaman chatbot GET /chatbot', async () => {
            const res = await request(app).get('/chatbot');
            expect(res.status).toBe(200);
        });

        it('merender halaman login GET /login', async () => {
            const res = await request(app).get('/login');
            expect(res.status).toBe(200);
        });

        it('merender halaman register GET /register', async () => {
            const res = await request(app).get('/register');
            expect(res.status).toBe(200);
        });
    });

    describe('POST /logout & Middleware Akses Terproteksi', () => {
        it('mengarahkan (302) ke /login saat logout dipanggil', async () => {
            const res = await request(app).post('/logout');

            expect(res.status).toBe(302);
            expect(res.headers.location).toBe('/login');
        });

        it('mengarahkan (302) tamu yang belum login ke /login saat membuka /kelola', async () => {
            const res = await request(app).get('/kelola');

            expect(res.status).toBe(302);
            expect(res.headers.location).toBe('/login');
        });
    });
});
