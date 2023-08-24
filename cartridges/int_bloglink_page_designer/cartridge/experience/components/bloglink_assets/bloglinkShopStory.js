'use strict';

const Template = require('dw/util/Template');
const HashMap = require('dw/util/HashMap');
const BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
const ContentMgr = require('dw/content/ContentMgr');
const Resource = require('dw/web/Resource');

/**
* Renders the bloglinkShopStory template
* @param {Object} context - The context object
* @param {Object} modelIn - The input model object
* @returns {string} - The rendered template
*/
module.exports.render = function (context, modelIn) {
    const model = modelIn || new HashMap();
    const content = context.content;
    const article = ContentMgr.getContent(content.articleId);
    const articlesProducts = BlogHelper.getArticlesProducts(article);

    model.shopStoryTitle = Resource.msg('blog.shopStory', 'bloglink', null);
    model.articlesProducts = articlesProducts;

    return new Template('experience/components/bloglink_assets/bloglinkShopStory').render(model).text;
};
