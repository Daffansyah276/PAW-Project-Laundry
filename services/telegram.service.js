const User = require('../models/userModel');
const { sendStatusToCustomer } = require('./email.service');
const laundryService = require('./laundry.service');
const { formatRupiah, formatTanggal, calculateOrderTotal } = require('../utils/format');

const TELEGRAM_API_BASE = 'https://api.telegram.org';
const PLACEHOLDER_VALUES = new Set(['your_bot_token', 'your_chat_id', '']);

const pollingState = {
    active: false,
    offset: 0,
    loopPromise: null,
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const getBotToken = () => {
    const token = String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
    return PLACEHOLDER_VALUES.has(token) ? '' : token;
};

const getAdminChatIds = () => String(process.env.TELEGRAM_CHAT_ID || '')
    .split(',')
    .map((id) => id.trim())
    .filter((id) => id && !PLACEHOLDER_VALUES.has(id));

const isTelegramConfigured = () => Boolean(getBotToken() && getAdminChatIds().length > 0);

const isAdminChat = (chatId) => {
    const admins = getAdminChatIds();
    return admins.includes(String(chatId || '').trim());
};

const sanitizeErrorMessage = (message) => {
    const token = getBotToken();
    const text = String(message || 'Unknown Telegram error');
    return token ? text.split(token).join('[REDACTED_TOKEN]') : text;
};

/**
 * Memanggil Telegram Bot API menggunakan native fetch.
 * Token bot tidak pernah dicatat dalam pesan error atau log.
 */
const callTelegramApi = async (method, payload = {}, timeoutMs = 10000) => {
    const token = getBotToken();
    if (!token) {
        const err = new Error('TELEGRAM_BOT_TOKEN belum dikonfigurasi.');
        err.code = 'TELEGRAM_NOT_CONFIGURED';
        throw err;
    }

    const url = `${TELEGRAM_API_BASE}/bot${token}/${method}`;
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(timeoutMs),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) {
        const apiErr = new Error(data.description || `Telegram API error HTTP ${response.status}`);
        apiErr.statusCode = data.error_code || response.status;
        throw apiErr;
    }

    return data.result;
};

/**
 * Mengirim pesan ke Chat ID tertentu. Tidak pernah melempar exception agar
 * proses bisnis web tidak terganggu saat pengiriman notifikasi gagal.
 */
const sendMessage = async (chatId, text) => {
    if (!getBotToken() || !chatId) {
        console.warn('[Telegram] Bot token atau Chat ID belum tersedia; pesan tidak dikirim.');
        return false;
    }

    try {
        await callTelegramApi('sendMessage', {
            chat_id: String(chatId),
            text: String(text || '').slice(0, 4096),
        });
        return true;
    } catch (err) {
        console.error('[Telegram] Gagal mengirim pesan:', sanitizeErrorMessage(err.message));
        return false;
    }
};

/**
 * Mengirim notifikasi ke semua Telegram Chat ID admin yang terdaftar.
 */
const notifyAdmins = async (text) => {
    const chatIds = getAdminChatIds();
    if (!getBotToken() || chatIds.length === 0) {
        console.warn('[Telegram] TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID belum dikonfigurasi; notifikasi dilewati.');
        return false;
    }

    const results = await Promise.all(chatIds.map((chatId) => sendMessage(chatId, text)));
    return results.some(Boolean);
};

/**
 * Memformat & mengirim notifikasi pesanan baru dari web ke Telegram admin.
 */
const sendNewOrderNotification = async (pesanan) => {
    const total = formatRupiah(calculateOrderTotal(pesanan));
    const estimasi = pesanan.estimasiSelesai ? formatTanggal(pesanan.estimasiSelesai) : '-';
    const message = [
        'PESANAN BARU - LAUNDRY SYAH JEHAN',
        '',
        `Nomor Pesanan: ${pesanan.kode}`,
        `Nama Pelanggan: ${pesanan.namaPelanggan}`,
        `Layanan: ${pesanan.layanan}`,
        `Berat: ${pesanan.berat} kg`,
        `Total: ${total}`,
        `Catatan: ${pesanan.catatan || '-'}`,
        `Estimasi Selesai: ${estimasi}`,
        `Status: ${pesanan.status || 'Dicuci'} (Berhasil dibuat)`,
    ].join('\n');

    return notifyAdmins(message);
};

/**
 * Mengirim notifikasi perubahan status pesanan ke Telegram admin.
 */
const sendOrderStatusNotification = async (pesanan, status) => {
    const message = [
        'UPDATE STATUS PESANAN',
        '',
        `Nomor Pesanan: ${pesanan.kode}`,
        `Pelanggan: ${pesanan.namaPelanggan}`,
        `Layanan: ${pesanan.layanan}`,
        `Status Baru: ${status}`,
    ].join('\n');

    return notifyAdmins(message);
};

const formatHelpMessage = (chatId) => {
    const adminNote = isAdminChat(chatId)
        ? 'Status Akses: Admin Terverifikasi'
        : `Chat ID Anda: ${chatId}\n(Simpan ID ini ke TELEGRAM_CHAT_ID pada file .env untuk mengaktifkan akses admin)`;

    return [
        'Selamat datang di Bot Resmi Laundry Syah Jehan (SyahWash)!',
        '',
        'Perintah yang tersedia:',
        '/start - Menampilkan panduan penggunaan bot',
        '/stok - Melihat daftar layanan, harga, dan ketersediaan stok',
        '/layanan - Alias untuk melihat layanan & stok tersedia',
        '/pesanan - Melihat antrean pesanan aktif (Khusus Admin)',
        '/ringkasan - Melihat ringkasan operasional & estimasi omzet (Khusus Admin)',
        '/cek <kode> - Melihat detail pesanan berdasarkan kode (Khusus Admin)',
        '/status <kode> <status_baru> - Ubah status pesanan (Khusus Admin)',
        '',
        adminNote,
    ].join('\n');
};

const parseCommand = (rawText) => {
    const trimmed = String(rawText || '').trim();
    if (!trimmed.startsWith('/')) return null;

    const parts = trimmed.split(/\s+/);
    const command = parts[0].split('@')[0].toLowerCase();
    const args = parts.slice(1);
    return { command, args };
};

/**
 * Memproses pesan masuk dari Telegram dan mengembalikan teks balasan.
 */
const processCommand = async (chatId, text) => {
    const parsed = parseCommand(text);
    if (!parsed) {
        return 'Ketik /start atau /help untuk melihat daftar perintah bot Laundry Syah Jehan.';
    }

    const { command, args } = parsed;

    if (command === '/start' || command === '/help') {
        return formatHelpMessage(chatId);
    }

    if (command === '/stok' || command === '/layanan') {
        const { items, total, tersedia } = await laundryService.getLayananSummary();
        if (total === 0) {
            return 'Belum ada data layanan laundry di database.';
        }

        const lines = items.map((item, idx) => (
            `${idx + 1}. ${item.nama}\n`
            + `   Tarif: ${formatRupiah(item.harga)} | Kategori: ${item.kategori}\n`
            + `   Status Stok: ${item.stok}`
        ));

        return [
            `DAFTAR LAYANAN & STOK (${tersedia}/${total} Tersedia)`,
            '',
            ...lines,
        ].join('\n');
    }

    // Command administratif hanya boleh dijalankan oleh admin yang terdaftar pada TELEGRAM_CHAT_ID
    const adminCommands = new Set(['/pesanan', '/ringkasan', '/cek', '/status']);
    if (adminCommands.has(command) && !isAdminChat(chatId)) {
        return [
            'Akses ditolak. Perintah administratif ini hanya dapat digunakan oleh admin yang diizinkan.',
            `Chat ID Anda: ${chatId}`,
        ].join('\n');
    }

    if (command === '/pesanan') {
        const { orders, totalActive } = await laundryService.getActiveOrdersSummary();
        if (totalActive === 0) {
            return 'Tidak ada antrean pesanan laundry aktif saat ini.';
        }

        const lines = orders.slice(0, 10).map((order, idx) => (
            `${idx + 1}. ${order.kode} — ${order.namaPelanggan}\n`
            + `   ${order.layanan} (${order.berat} kg | ${formatRupiah(calculateOrderTotal(order))})\n`
            + `   Status: ${order.status}`
        ));

        const footer = totalActive > 10 ? `\n\nMenampilkan 10 dari ${totalActive} pesanan aktif.` : '';
        return [`ANTREAN PESANAN AKTIF (${totalActive})`, '', ...lines].join('\n') + footer;
    }

    if (command === '/ringkasan') {
        const [layanan, pesanan] = await Promise.all([
            laundryService.getLayananSummary(),
            laundryService.getActiveOrdersSummary(),
        ]);

        return [
            'RINGKASAN OPERASIONAL LAUNDRY SYAH JEHAN',
            '',
            `Layanan Tersedia: ${layanan.tersedia} dari ${layanan.total} layanan`,
            `Pesanan Aktif: ${pesanan.totalActive} pesanan`,
            `Siap Diambil: ${pesanan.readyForPickup} pesanan`,
            `Estimasi Omzet Aktif: ${formatRupiah(pesanan.totalEstimasiOmzet)}`,
        ].join('\n');
    }

    if (command === '/cek') {
        const kode = args[0];
        if (!kode) {
            return 'Format salah. Gunakan: /cek <kode_pesanan>\nContoh: /cek LND-123456-789';
        }

        const pesanan = await laundryService.findOrderByCode(kode);
        if (!pesanan) {
            return `Pesanan dengan kode "${kode}" tidak ditemukan.`;
        }

        return [
            `DETAIL PESANAN ${pesanan.kode}`,
            '',
            `Pelanggan: ${pesanan.namaPelanggan}`,
            `Layanan: ${pesanan.layanan}`,
            `Berat: ${pesanan.berat} kg`,
            `Total: ${formatRupiah(calculateOrderTotal(pesanan))}`,
            `Status: ${pesanan.status}`,
            `Catatan: ${pesanan.catatan || '-'}`,
            `Estimasi Selesai: ${formatTanggal(pesanan.estimasiSelesai)}`,
        ].join('\n');
    }

    if (command === '/status') {
        const kode = args[0];
        const statusInput = args.slice(1).join(' ').trim();
        if (!kode || !statusInput) {
            return [
                'Format salah. Gunakan: /status <kode_pesanan> <status_baru>',
                `Status yang valid: ${laundryService.ORDER_STATUSES.join(', ')}`,
            ].join('\n');
        }

        const matchedStatus = laundryService.ORDER_STATUSES.find(
            (s) => s.toLowerCase() === statusInput.toLowerCase(),
        ) || statusInput;

        const result = await laundryService.updateOrderStatus({ kode, status: matchedStatus });
        if (result.error) {
            return `${result.error}\nStatus yang valid: ${laundryService.ORDER_STATUSES.join(', ')}`;
        }

        const customer = await User.User.findByPk(result.pesanan.customerId).catch(() => null);
        if (customer) {
            await sendStatusToCustomer(result.pesanan, customer.email, result.pesanan.status);
        }

        return `Status pesanan ${result.pesanan.kode} (${result.pesanan.namaPelanggan}) berhasil diperbarui menjadi: ${result.pesanan.status}.`;
    }

    return `Perintah "${command}" tidak dikenali.\nKetik /start untuk melihat daftar perintah yang tersedia.`;
};

/**
 * Menangani satu objek update dari Telegram getUpdates.
 */
const handleUpdate = async (update) => {
    const msg = update?.message;
    if (!msg || !msg.chat || !msg.text) return false;

    try {
        const reply = await processCommand(msg.chat.id, msg.text);
        return await sendMessage(msg.chat.id, reply);
    } catch (err) {
        console.error('[Telegram] Gagal memproses command:', sanitizeErrorMessage(err.message));
        await sendMessage(msg.chat.id, 'Terjadi kesalahan saat mengambil data aplikasi. Silakan coba lagi.');
        return false;
    }
};

/**
 * Menjalankan satu siklus Long Polling ke Telegram Bot API getUpdates.
 */
const pollOnce = async () => {
    const updates = await callTelegramApi(
        'getUpdates',
        {
            offset: pollingState.offset,
            timeout: 25,
            allowed_updates: ['message'],
        },
        32000,
    );

    for (const update of updates) {
        if (typeof update.update_id === 'number' && update.update_id >= pollingState.offset) {
            pollingState.offset = update.update_id + 1;
        }
        await handleUpdate(update);
    }

    return updates.length;
};

/**
 * Memulai loop Long Polling (maksimal 1 proses aktif untuk 1 bot token).
 */
const startPolling = () => {
    if (!getBotToken()) {
        console.warn('[Telegram] TELEGRAM_BOT_TOKEN belum diatur di .env; Long Polling tidak dijalankan.');
        return false;
    }
    if (pollingState.active) {
        console.warn('[Telegram] Long Polling sudah aktif, mencegah duplikasi proses polling.');
        return false;
    }

    pollingState.active = true;
    console.log('[Telegram] Long Polling Bot Telegram aktif.');

    const loop = async () => {
        while (pollingState.active) {
            try {
                await pollOnce();
            } catch (err) {
                if (!pollingState.active) break;

                const status = err?.statusCode;
                console.error('[Telegram] Polling error:', sanitizeErrorMessage(err.message));

                if (status === 401 || status === 404) {
                    console.error('[Telegram] Token bot tidak valid. Long Polling dihentikan.');
                    pollingState.active = false;
                    break;
                }

                // Jika terjadi 409 Conflict (misalnya proses lama baru dimatikan), beri jeda lebih lama
                await sleep(status === 409 ? 3000 : 2000);
            }
        }
    };

    pollingState.loopPromise = loop();
    return true;
};

const stopPolling = () => {
    pollingState.active = false;
};

module.exports = {
    getBotToken,
    getAdminChatIds,
    isTelegramConfigured,
    isAdminChat,
    callTelegramApi,
    sendMessage,
    notifyAdmins,
    sendNewOrderNotification,
    sendOrderStatusNotification,
    processCommand,
    handleUpdate,
    pollOnce,
    startPolling,
    stopPolling,
    pollingState,
};
