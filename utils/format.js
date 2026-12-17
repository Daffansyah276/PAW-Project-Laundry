/**
 * Helper pemformatan bersama (prinsip DRY) untuk web controller dan layanan Telegram.
 */
const formatRupiah = (angka) => `Rp ${Number(angka || 0).toLocaleString('id-ID')}`;

const formatTanggal = (tanggal) => new Date(tanggal).toLocaleDateString('id-ID', {
    dateStyle: 'full',
});

const calculateOrderTotal = (pesanan) => {
    if (!pesanan) return 0;
    return Math.round(Number(pesanan.hargaPerKg || 0) * Number(pesanan.berat || 0));
};

module.exports = {
    formatRupiah,
    formatTanggal,
    calculateOrderTotal,
};
