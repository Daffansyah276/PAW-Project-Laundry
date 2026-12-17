const Produk = require('../models/produkModel');
const Pesanan = require('../models/pesananModel');
const Notifikasi = require('../models/notifikasiModel');
const { calculateOrderTotal } = require('../utils/format');

const ORDER_STATUSES = ['Dicuci', 'Kering', 'Disetrika', 'Siap Ambil', 'Diambil'];

/**
 * Mengambil ringkasan data layanan & stok produk dari database.
 * Dipakai bersama oleh aplikasi web maupun Telegram Bot (DRY).
 */
const getLayananSummary = async () => {
    const items = await Produk.getAll();
    const tersedia = items.filter((item) => String(item.stok).toLowerCase() === 'tersedia').length;
    return {
        items,
        total: items.length,
        tersedia,
        tidakTersedia: items.length - tersedia,
    };
};

/**
 * Mengambil daftar dan ringkasan pesanan aktif dari database.
 */
const getActiveOrdersSummary = async () => {
    const orders = await Pesanan.findActive();
    const readyForPickup = orders.filter((order) => order.status === 'Siap Ambil').length;
    const totalEstimasiOmzet = orders.reduce((sum, order) => sum + calculateOrderTotal(order), 0);

    return {
        orders,
        totalActive: orders.length,
        readyForPickup,
        totalEstimasiOmzet,
    };
};

/**
 * Mencari pesanan berdasarkan kode unik pesanan (mis. LND-123456-789).
 */
const findOrderByCode = async (kode) => {
    const cleanCode = String(kode || '').trim().toUpperCase();
    if (!cleanCode) return null;
    return Pesanan.Pesanan.findOne({ where: { kode: cleanCode } });
};

/**
 * Membangun pesan notifikasi pelanggan saat status pesanan berubah.
 */
const buildStatusNotificationText = (kode, status) => (
    status === 'Siap Ambil'
        ? `Cucian ${kode} sudah siap diambil. Terima kasih telah menggunakan Laundry Syah Jehan.`
        : `Status pesanan ${kode} diperbarui menjadi: ${status}.`
);

/**
 * Memperbarui status pesanan (oleh ID atau Kode) dan membuat notifikasi dalam aplikasi.
 */
const updateOrderStatus = async ({ id = null, kode = null, status }) => {
    if (!ORDER_STATUSES.includes(status)) {
        return { error: 'Status pesanan tidak valid.', httpStatus: 400 };
    }

    const pesanan = id ? await Pesanan.findById(id) : await findOrderByCode(kode);
    if (!pesanan) {
        return { error: 'Pesanan tidak ditemukan.', httpStatus: 404 };
    }

    await pesanan.update({ status });
    const pesan = buildStatusNotificationText(pesanan.kode, status);
    await Notifikasi.Notifikasi.create({ userId: pesanan.customerId, pesan });

    return { pesanan, pesan };
};

module.exports = {
    ORDER_STATUSES,
    getLayananSummary,
    getActiveOrdersSummary,
    findOrderByCode,
    buildStatusNotificationText,
    updateOrderStatus,
};
