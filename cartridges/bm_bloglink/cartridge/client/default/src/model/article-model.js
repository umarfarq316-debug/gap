/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

import { computed, action, thunk } from 'easy-peasy';
import { getGlobalUrls, getRequest } from '../helpers';

const api = getGlobalUrls();

let articlesModel = {
    articles: [],
    products: [],
    loadMore: false,
    loadMoreArticles: action((state, payload) => {
        let mutateState = state;
        mutateState.loadMore = payload;
    }),
    loadArticles: action((state, payload) => {
        let mutateState = state;
        mutateState.articles = payload;
    }),
    loadServerArticles: thunk(async (actions, payload) => {
        let {
            start = 1, size = null, q = '', sort = null, count = null
        } = payload;
        let res = await getRequest(api?.articleSearch, {
            start, size, q, sort, count
        });
        let { success, data } = res;
        if (success) {
            actions.loadArticles(data.articles.length ? data.articles : []);
            actions.loadMoreArticles(data.loadMore);
        }
    }),
    getById: computed((state) => (id) => {
        let result;
        if (id) {
            result = state.articles.find(article => article.id.toString() === id.toString());
        }

        return result;
    }),
    getAll: computed((state) => () => {
        let mapped = state.articles.map((article, index) => ({
            ...article,
            key: index
        }));

        return mapped;
    }),
    add: action((state, payload) => {
        let mutateState = state;
        mutateState.articles = [...state.articles, payload];
    }),
    remove: action((state, payload) => {
        let mutateState = state;
        mutateState.articles = state.articles.filter(article => article.id !== payload.id);
    }),
    update: action((state, payload) => {
        let mutateState = state;
        let index = state.articles.findIndex(article => article.id === (payload.prevId || payload.id));

        mutateState.articles[index] = payload;
    }),
    getProducts: computed(state => () => {
        return state.products;
    }),
    loadProducts: action((state, payload) => {
        let mutateState = state;
        mutateState.products = payload;
    }),
    findProducts: thunk(async (actions, payload) => {
        let { key } = payload;
        let res = await getRequest(api?.findProduct, { key });
        let { success, data } = res;
        if (success) {
            actions.loadProducts(data);
        }
    })
};

export default articlesModel;
