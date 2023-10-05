/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */
// API includes
const DWSearchModel = require('dw/catalog/SearchModel');
const ContentSearchModel = require('dw/content/ContentSearchModel');

const SearchModel = {};
/**
 * @param {dw.web.HttpParameterMap} requestParams The map containing the parameters of request.
 * @param {dw.web.HttpParameter} params.srule Sorting Rule
 * @param {dw.web.HttpParameter} params.q Search Phrase
 * @param {dw.web.HttpParameter} params.blog_year Year refinement value
 * @param {dw.web.HttpParameter} params.blog_month Month refinement value
 * @returns {dw.content.ContentSearchModel} The interface to a content search result.
 */
SearchModel.constructSearch = function (requestParams) {
    const BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
    const params = requestParams || {};

    const srule = Object.prototype.hasOwnProperty.call(params, 'srule') && !empty(params.srule) ? params.srule : '';
    const q = Object.prototype.hasOwnProperty.call(params, 'q') && !empty(params.q) ? params.q : '';
    const year = Object.prototype.hasOwnProperty.call(params, 'blog_year') && !empty(params.blog_year) ? params.blog_year : '';
    const month = Object.prototype.hasOwnProperty.call(params, 'blog_month') && !empty(params.blog_month) ? params.blog_month : '';

    const apiContentSearch = new ContentSearchModel();

    apiContentSearch.setRecursiveFolderSearch(true);

    switch (srule) {
        case 'oldest':
            apiContentSearch.setSortingCondition('BlogLinkArticleDateInMilliseconds', DWSearchModel.SORT_DIRECTION_ASCENDING);
            break;
        case 'newest':
            apiContentSearch.setSortingCondition('BlogLinkArticleDateInMilliseconds', DWSearchModel.SORT_DIRECTION_DESCENDING);
            break;
        case 'name-ascending':
            apiContentSearch.setSortingCondition('name', DWSearchModel.SORT_DIRECTION_ASCENDING);
            break;
        case 'name-descending':
            apiContentSearch.setSortingCondition('name', DWSearchModel.SORT_DIRECTION_DESCENDING);
            break;
        default:
            apiContentSearch.setSortingCondition('BlogLinkArticleDateInMilliseconds', DWSearchModel.SORT_DIRECTION_DESCENDING);
            break;
    }

    if (q) {
        apiContentSearch.setSearchPhrase(q);
    }
    if (year) {
        apiContentSearch.addRefinementValues('BlogLinkArticleDateYear', year);
        if (month) {
            const index = BlogHelper.static.months.indexOf(month).toString();
            apiContentSearch.addRefinementValues('BlogLinkArticleDateMonth', index);
        }
    }

    return apiContentSearch;
};

module.exports = SearchModel;
