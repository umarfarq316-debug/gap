'use strict';

const Template = require('dw/util/Template');
const HashMap = require('dw/util/HashMap');
const ContentMgr = require('dw/content/ContentMgr');
const PDArticleModel = require('*/cartridge/models/PDArticleModel');
const Resource = require('dw/web/Resource');
const URLUtils = require('dw/web/URLUtils');

module.exports.render = function (context, modelIn) {
    let model = modelIn || new HashMap();
    const content = context.content;
    const article = ContentMgr.getContent(content.articleId);
    const blogLinkHomeUrl = URLUtils.url('BlogLink-Home');
    const blogLinkTitle = Resource.msg('blog.blog', 'bloglink', null);

    model.content = new PDArticleModel(article);
    model.blogLinkHomeUrl = blogLinkHomeUrl;
    model.blogLinkTitle = blogLinkTitle;

    return new Template('experience/components/bloglink_dynamic/bloglinkArticleDetail').render(model).text;
};
