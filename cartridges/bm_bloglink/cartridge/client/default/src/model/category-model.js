/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

import { computed, action, thunk } from 'easy-peasy';
import { getGlobalUrls, getRequest } from '../helpers';

const api = getGlobalUrls();

const categoriesModel = {
    categories: [],
    uncategorized: [],
    loadMore: false,
    loadMoreCategories: action((state, payload) => {
        let mutateState = state;
        mutateState.loadMore = payload;
    }),
    loadCategories: action((state, payload) => {
        let mutateState = state;
        mutateState.categories = payload;
    }),
    loadUncategorized: action((state, payload) => {
        let mutateState = state;
        mutateState.uncategorized = payload;
    }),
    loadServerCategories: thunk(async (actions, payload) => {
        let {
            start = 1, size = null, q = '', sort = null, count = null
        } = payload;

        let res = await getRequest(api?.categorySearch, {
            start, size, q, sort, count
        });
        let { success, data } = res;
        if (success) {
            actions.loadUncategorized(data.uncategorized ? [data.uncategorized] : []);
            actions.loadCategories(data.foldersData.length ? data.foldersData : []);
            actions.loadMoreCategories(data.loadMore);
        }
    }),
    getUncategorized: computed((state) => () => {
        let uncategorized = state.uncategorized;
        if (uncategorized.length > 0) {
            uncategorized[0].key = state.categories.length;
        }
        return uncategorized;
    }),
    getById: computed((state) => (id) => {
        return state.categories.find((cat) => cat.id === id);
    }),
    getAll: computed((state) => () => {
        let mapped = state.categories.map((cat, index) => ({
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
        let index = state.categories.findIndex((cat) => cat.id === (payload.prevId || payload.id));
        state.categories[index] = payload;
    })
};

export default categoriesModel;
