const { requireAuth, requireAdmin } = require('../../../middlewares/auth');

describe('Middleware: Auth', () => {
    const mockResponse = () => {
        const res = {};
        res.redirect = vi.fn().mockReturnValue(res);
        res.status = vi.fn().mockReturnValue(res);
        res.send = vi.fn().mockReturnValue(res);
        return res;
    };

    describe('requireAuth', () => {
        it('mengarahkan ke /login jika belum ada session user', () => {
            const req = { session: {} };
            const res = mockResponse();
            const next = vi.fn();

            requireAuth(req, res, next);

            expect(res.redirect).toHaveBeenCalledWith('/login');
            expect(next).not.toHaveBeenCalled();
        });

        it('memanggil next() jika user sudah login di session', () => {
            const req = { session: { user: { id: 1, role: 'customer' } } };
            const res = mockResponse();
            const next = vi.fn();

            requireAuth(req, res, next);

            expect(next).toHaveBeenCalledTimes(1);
            expect(res.redirect).not.toHaveBeenCalled();
        });
    });

    describe('requireAdmin', () => {
        it('mengarahkan ke /login jika tidak ada session user sama sekali', () => {
            const req = { session: null };
            const res = mockResponse();
            const next = vi.fn();

            requireAdmin(req, res, next);

            expect(res.redirect).toHaveBeenCalledWith('/login');
            expect(next).not.toHaveBeenCalled();
        });

        it('mengembalikan status 403 jika role user bukan admin', () => {
            const req = { session: { user: { id: 2, role: 'customer' } } };
            const res = mockResponse();
            const next = vi.fn();

            requireAdmin(req, res, next);

            expect(res.status).toHaveBeenCalledWith(403);
            expect(res.send).toHaveBeenCalledWith('Halaman ini hanya dapat diakses admin.');
            expect(next).not.toHaveBeenCalled();
        });

        it('memanggil next() jika role user adalah admin', () => {
            const req = { session: { user: { id: 1, role: 'admin' } } };
            const res = mockResponse();
            const next = vi.fn();

            requireAdmin(req, res, next);

            expect(next).toHaveBeenCalledTimes(1);
            expect(res.status).not.toHaveBeenCalled();
        });
    });
});
