/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

import { computed, action, thunk } from 'easy-peasy';

import { getGlobalUrls, getRequest } from '../helpers';

const api = getGlobalUrls();

const mediaModel = {
    media: [],
    loadMedia: action((state, payload) => {
        state.media = payload;
    }),
    loadServerMedia: thunk(async (actions) => {
        const res = await getRequest(api?.getMedia);

        if (res.success && res.data) {
            actions.loadMedia(res.data);
        }
    }),
    getAll: computed((state) => () => {
        const mapped = state.media.map((media) => ({
            ...media
        }));
        return mapped;
    }),
    remove: action((state, payload) => {
        state.media = state.media.filter((img) => img.id !== payload.id);
    }),

    add: action((state, payload) => {
        state.media = [...state.media, payload];
    })
};

export default mediaModel;
