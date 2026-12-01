const geminiService = require('../../../services/gemini.service');
const chatController = require('../../../controllers/chat.controller');

describe('Controller: chat.controller', () => {
    let req, res;

    beforeEach(() => {
        vi.restoreAllMocks();
        req = {
            body: { message: 'Berapa harga cuci kiloan?' },
            session: { user: { id: 1, nama: 'Jehan' } }
        };
        res = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn().mockReturnThis()
        };
    });

    it('mengembalikan status 200 dan pesan balasan AI jika askGemini sukses', async () => {
        vi.spyOn(geminiService, 'askGemini').mockResolvedValue('Harga cuci kiloan adalah Rp 7.000/kg');

        await chatController.chat(req, res);

        expect(geminiService.askGemini).toHaveBeenCalledWith('Berapa harga cuci kiloan?', req.session.user);
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
            success: true,
            data: {
                reply: 'Harga cuci kiloan adalah Rp 7.000/kg'
            }
        });
    });

    it('mengembalikan status 503 jika askGemini melempar exception/error', async () => {
        vi.spyOn(geminiService, 'askGemini').mockRejectedValue(new Error('Koneksi AI gagal'));

        await chatController.chat(req, res);

        expect(res.status).toHaveBeenCalledWith(503);
        expect(res.json).toHaveBeenCalledWith({
            success: false,
            error: 'Koneksi AI gagal'
        });
    });
});
