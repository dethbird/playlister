import { apiBaseUrl, apiRequest } from './apiConfig';

describe('apiRequest', () => {

    beforeAll(() => {
        delete window.location;
        window.location = { assign: jest.fn() };
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    test('returns the response when status is ok', async () => {
        const mockResponse = { data: '12345' };
        global.fetch = jest.fn(() =>
            Promise.resolve({
                status: 200,
                ok: true,
                json: () => Promise.resolve(mockResponse),
            })
        );

        const response = await apiRequest('/fake-endpoint');
        const data = await response.json();

        expect(data).toEqual(mockResponse);
        expect(fetch).toHaveBeenCalledTimes(1);
        expect(fetch).toHaveBeenCalledWith(apiBaseUrl + '/fake-endpoint', undefined);

    });

    test('does not log out for non-authentication errors', async () => {
        const response = {
            status: 500,
            ok: false,
            json: () => Promise.resolve({ message: 'Last.fm unavailable' }),
        };
        global.fetch = jest.fn(() =>
            Promise.resolve(response)
        );
        await expect(apiRequest('/player/lastfm/artist?artist=test')).resolves.toBe(response);

        expect(fetch).toHaveBeenCalledTimes(1);
        expect(fetch).toHaveBeenCalledWith(apiBaseUrl + '/player/lastfm/artist?artist=test', undefined);
        expect(window.location.assign).not.toHaveBeenCalled();
    });

    test('sends user to logout for an unauthorized response', async () => {
        global.fetch = jest.fn(() =>
            Promise.resolve({
                status: 401,
                ok: false,
                json: () => Promise.resolve({ message: 'Unauthorized' }),
            })
        );

        await apiRequest('/player/currently-playing');

        expect(window.location.assign).toHaveBeenCalledWith(apiBaseUrl + '/logout?error=apiRequestFailed');
    });

    test('rejects network failures without logging out', async () => {
        const error = new Error('Network error');
        global.fetch = jest.fn(() =>
            Promise.reject(error)
        );

        await expect(apiRequest('/fake-endpoint')).rejects.toBe(error);
        expect(window.location.assign).not.toHaveBeenCalled();
    });

});
