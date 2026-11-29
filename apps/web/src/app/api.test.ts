import { api } from '../lib/api';

global.fetch = jest.fn();

describe('api client', () => {
  beforeEach(() => jest.clearAllMocks());

  it('get calls fetch with correct url', async () => {
    (fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ data: [] }),
    });
    const result = await api.get('/raffles');
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/raffles'),
      expect.objectContaining({ headers: expect.any(Object) }),
    );
    expect(result).toEqual({ data: [] });
  });

  it('throws on non-ok response', async () => {
    (fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 404,
      text: async () => 'Not Found',
    });
    await expect(api.get('/missing')).rejects.toThrow('API error 404');
  });
});
