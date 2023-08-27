/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

import { computed, action, thunk } from 'easy-peasy';
import { getGlobalUrls, getRequest } from '../helpers';

const api = getGlobalUrls();

const tagsModel = {
    tags: [],
    loadMore: false,
    loadMoreTags: action((state, payload) => {
        const mutateState = state;
        mutateState.loadMore = payload;
    }),
    loadTags: action((state, payload) => {
        state.tags = payload;
    }),
    loadServerTags: thunk(async (actions, payload) => {
        const {
            start = 1, size = null, q = '', sort = null, count = null
        } = payload;

        const res = await getRequest(api?.tagSearch, {
            start, size, q, sort, count
        });
        const { success, data } = res;

        if (success) {
            actions.loadTags(data.foldersData.length ? data.foldersData : []);
            actions.loadMoreTags(data.loadMore);
        }
    }),
    getById: computed((state) => (id) => {
        return state.tags.find((tag) => tag.id === id);
    }),
    getAll: computed((state) => () => {
        const mapped = state.tags.map((tag, index) => ({
            ...tag,
            key: index
        }));

        return mapped;
    }),
    getAllIds: computed((state) => () => {
        return state.tags.map((tag) => tag.id);
    }),
    add: action((state, payload) => {
        state.tags = [...state.tags, payload];
    }),
    remove: action((state, payload) => {
        state.tags = state.tags.filter((tag) => tag.id !== payload.id);
    }),
    update: action((state, payload) => {
        const index = state.tags.findIndex((tag) => tag.id === (payload.prevId || payload.id));
        state.tags[index] = payload;
    })
};

export default tagsModel;
