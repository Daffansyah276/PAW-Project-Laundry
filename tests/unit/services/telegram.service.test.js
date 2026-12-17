const telegramService = require('../../../services/telegram.service');
const laundryService = require('../../../services/laundry.service');

describe('Service: telegram.service', () => {
    const originalEnv = process.env;

    beforeEach(() => {
        vi.restoreAllMocks();
        process.env = { ...originalEnv };
        process.env.TELEGRAM_BOT_TOKEN = '123456:TEST_TOKEN';
        process.env.TELEGRAM_CHAT_ID = '999888777';
        telegramService.stopPolling();
    });

    afterEach(() => {
        process.env = originalEnv;
    });

    it('memvalidasi konfigurasi Telegram dan akses admin chat', () => {
        expect(telegramService.isTelegramConfigured()).toBe(true);
        expect(telegramService.isAdminChat('999888777')).toBe(true);
        expect(telegramService.isAdminChat('111222333')).toBe(false);
    });

    it('membalas /start dengan panduan penggunaan bot', async () => {
        const reply = await telegramService.processCommand('999888777', '/start');
        expect(reply).toContain('Bot Resmi Laundry Syah Jehan');
        expect(reply).toContain('/stok');
        expect(reply).toContain('Admin Terverifikasi');
    });

    it('membalas /stok dengan data layanan dari laundryService', async () => {
        vi.spyOn(laundryService, 'getLayananSummary').mockResolvedValue({
            items: [
                { nama: 'Cuci Komplit Reguler', harga: 6000, kategori: 'Layanan Kiloan', stok: 'Tersedia' },
            ],
            total: 1,
            tersedia: 1,
            tidakTersedia: 0,
        });

        const reply = await telegramService.processCommand('111222333', '/stok');
        expect(reply).toContain('DAFTAR LAYANAN & STOK (1/1 Tersedia)');
        expect(reply).toContain('Cuci Komplit Reguler');
        expect(reply).toContain('Rp 6.000');
    });

    it('menolak command administratif (/pesanan, /ringkasan, /cek, /status) jika bukan admin', async () => {
        const reply = await telegramService.processCommand('111222333', '/pesanan');
        expect(reply).toContain('Akses ditolak');
    });

    it('mengizinkan admin melihat /ringkasan operasional', async () => {
        vi.spyOn(laundryService, 'getLayananSummary').mockResolvedValue({
            items: [],
            total: 5,
            tersedia: 5,
            tidakTersedia: 0,
        });
        vi.spyOn(laundryService, 'getActiveOrdersSummary').mockResolvedValue({
            orders: [],
            totalActive: 3,
            readyForPickup: 1,
            totalEstimasiOmzet: 75000,
        });

        const reply = await telegramService.processCommand('999888777', '/ringkasan');
        expect(reply).toContain('RINGKASAN OPERASIONAL');
        expect(reply).toContain('Pesanan Aktif: 3 pesanan');
        expect(reply).toContain('Siap Diambil: 1 pesanan');
    });

    it('tidak melempar error (graceful) saat pengiriman notifikasi Telegram gagal', async () => {
        vi.spyOn(global, 'fetch').mockRejectedValue(new Error('Network down'));

        const result = await telegramService.sendNewOrderNotification({
            kode: 'LND-001',
            namaPelanggan: 'Budi',
            layanan: 'Cuci Komplit Reguler',
            berat: 2,
            hargaPerKg: 6000,
            catatan: '',
            status: 'Dicuci',
            estimasiSelesai: new Date().toISOString(),
        });

        expect(result).toBe(false);
    });
});
