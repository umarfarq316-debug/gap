/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

import { createStore } from 'easy-peasy';
import articlesModel from '../model/article-model';
import tagsModel from '../model/tag-model';
import categoriesModel from '../model/category-model';
import mediaModel from '../model/media-model';

const store = createStore({
    articles: articlesModel,
    tags: tagsModel,
    categories: categoriesModel,
    media: mediaModel
});

export default store;
