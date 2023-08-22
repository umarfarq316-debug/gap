/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

import { computed, action, thunk } from 'easy-peasy';
import { getGlobalUrls, getRequest } from '../helpers';

const api = getGlobalUrls();

const categoriesModel = {
    categories: [],
    loadMore: false,
    loadMoreCategories: action((state, payload) => {
        var mutateState = state;
        mutateState.loadMore = payload;
    }),
    loadCategories: action((state, payload) => {
        let mutateState = state;
        mutateState.categories = payload;
    }),
    loadServerCategories: thunk(async (actions, payload) => {
        const { start = 1, size = null, q = '', sort = null, count = null } = payload;

        const res = await getRequest(api?.categorySearch, { start, size, q, sort, count });
        const { success, data } = res;

        if (success) {
            actions.loadCategories(data.foldersData.length ? data.foldersData : []);
            actions.loadMoreCategories(data.loadMore);
        }
    }),
    getById: computed((state) => (id) => {
        return state.categories.find((cat) => cat.id === id);
    }),
    getAll: computed((state) => () => {
        const mapped = state.categories.map((cat, index) => ({
            ...cat,
            key: index
        }));

        return mapped;
    }),
    add: action((state, payload) => {
        state.categories = [...state.categories, payload];
    }),
    remove: action((state, payload) => {
        state.categories = state.categories.filter((cat) => cat.id !== payload.id);
    }),
    update: action((state, payload) => {
        const index = state.categories.findIndex((cat) => cat.id === (payload.prevId || payload.id));
        state.categories[index] = payload;
    })
};

export default categoriesModel;
