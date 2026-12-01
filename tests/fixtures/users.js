const mockAdmin = {
    id: 1,
    nama: 'Admin Laundry',
    email: 'admin@laundrysyahjehan.com',
    role: 'admin',
};

const mockCustomer = {
    id: 2,
    nama: 'Syah Jehan',
    email: 'customer@example.com',
    role: 'customer',
};

const validRegisterData = {
    nama: 'Pelanggan Baru',
    email: 'baru@example.com',
    telepon: '081234567890',
    password: 'password123',
    konfirmasiPassword: 'password123',
};

const validLoginData = {
    email: 'customer@example.com',
    password: 'password123',
};

module.exports = {
    mockAdmin,
    mockCustomer,
    validRegisterData,
    validLoginData,
};
