const validateChatInput = require('../../../middlewares/validateChatInput');

describe('Middleware: validateChatInput', () => {
    const mockResponse = () => {
        const res = {};
        res.status = vi.fn().mockReturnValue(res);
        res.json = vi.fn().mockReturnValue(res);
        return res;
    };

    it('mengembalikan status 400 jika field message tidak disertakan atau null', () => {
        const req = { body: {} };
        const res = mockResponse();
        const next = vi.fn();

        validateChatInput(req, res, next);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
            success: false,
            error: 'Field "message" wajib disertakan.'
        }));
        expect(next).not.toHaveBeenCalled();
    });

    it('mengembalikan status 400 jika message bukan tipe string', () => {
        const req = { body: { message: 12345 } };
        const res = mockResponse();
        const next = vi.fn();

        validateChatInput(req, res, next);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
            success: false,
            error: 'Field "message" harus berupa teks.'
        }));
        expect(next).not.toHaveBeenCalled();
    });

    it('mengembalikan status 400 jika pesan kosong atau hanya spasi', () => {
        const req = { body: { message: '    ' } };
        const res = mockResponse();
        const next = vi.fn();

        validateChatInput(req, res, next);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
            success: false,
            error: 'Pesan tidak boleh kosong.'
        }));
        expect(next).not.toHaveBeenCalled();
    });

    it('mengembalikan status 400 jika panjang pesan melebihi 500 karakter', () => {
        const req = { body: { message: 'A'.repeat(501) } };
        const res = mockResponse();
        const next = vi.fn();

        validateChatInput(req, res, next);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
            success: false,
            error: expect.stringContaining('Maksimal 500 karakter')
        }));
        expect(next).not.toHaveBeenCalled();
    });

    it('memanggil next() dan melakukan trim jika pesan valid', () => {
        const req = { body: { message: '  Berapa harga cuci kiloan?  ' } };
        const res = mockResponse();
        const next = vi.fn();

        validateChatInput(req, res, next);

        expect(req.body.message).toBe('Berapa harga cuci kiloan?');
        expect(next).toHaveBeenCalledTimes(1);
        expect(res.status).not.toHaveBeenCalled();
    });
});
