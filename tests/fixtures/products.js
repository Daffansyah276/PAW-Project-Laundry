const mockProductList = [
    {
        id: 1,
        nama: 'Cuci Kering Reguler',
        deskripsi: 'Cuci bersih dan kering dalam 2 hari',
        kategori: 'Layanan Kiloan',
        harga: 7000,
        stok: 'Tersedia'
    },
    {
        id: 2,
        nama: 'Cuci Setrika Express',
        deskripsi: 'Selesai dalam 24 jam rapi dan wangi',
        kategori: 'Layanan Kilat',
        harga: 12000,
        stok: 'Tersedia'
    }
];

const mockProduct = {
    id: 1,
    nama: 'Cuci Kering Reguler',
    deskripsi: 'Cuci bersih dan kering dalam 2 hari',
    kategori: 'Layanan Kiloan',
    harga: 7000,
    stok: 'Tersedia'
};

const validNewProduct = {
    nama: 'Dry Cleaning Jas',
    deskripsi: 'Perawatan khusus pakaian formal jas dan blazer',
    kategori: 'Satuan Khusus',
    harga: 35000,
    stok: 'Tersedia'
};

const invalidProduct = {
    nama: '',
    harga: -5000
};

module.exports = {
    mockProductList,
    mockProduct,
    validNewProduct,
    invalidProduct
};
