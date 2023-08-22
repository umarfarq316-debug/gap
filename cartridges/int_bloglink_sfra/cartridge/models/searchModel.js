/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */
// API includes
var DWSearchModel = require('dw/catalog/SearchModel');
var ContentSearchModel = require('dw/content/ContentSearchModel');

var SearchModel = {};
/**
 * @param {dw.web.HttpParameterMap} requestParams The map containing the parameters of request.
 * @param {dw.web.HttpParameter} params.srule Sorting Rule
 * @param {dw.web.HttpParameter} params.q Search Phrase
 * @param {dw.web.HttpParameter} params.blog_year Year refinement value
 * @param {dw.web.HttpParameter} params.blog_month Month refinement value
 * @returns {dw.content.ContentSearchModel} The interface to a content search result.
 */
SearchModel.constructSearch = function (requestParams) {
    var BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
    var params = requestParams || {};

    var srule = Object.prototype.hasOwnProperty.call(params, 'srule') && !empty(params.srule) && params.srule.value ? params.srule.value : '';
    var q = Object.prototype.hasOwnProperty.call(params, 'q') && !empty(params.q) && params.q.value ? params.q.value : '';
    var year = Object.prototype.hasOwnProperty.call(params, 'blog_year') && !empty(params.blog_year) && params.blog_year.value ? params.blog_year.stringValue : '';
    var month = Object.prototype.hasOwnProperty.call(params, 'blog_month') && !empty(params.blog_month) && params.blog_month.value ? params.blog_month.stringValue : '';

    var apiContentSearch = new ContentSearchModel();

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
        apiContentSearch.setSearchPhrase(params.q);
    }
    if (year) {
        apiContentSearch.addRefinementValues('BlogLinkArticleDateYear', year);
        if (month) {
            var index = BlogHelper.static.months.indexOf(month).toString();
            apiContentSearch.addRefinementValues('BlogLinkArticleDateMonth', index);
        }
    }

    return apiContentSearch;
};

module.exports = SearchModel;
