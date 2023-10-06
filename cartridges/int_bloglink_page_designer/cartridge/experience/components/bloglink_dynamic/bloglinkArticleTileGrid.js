'use strict';

const Template = require('dw/util/Template');
const HashMap = require('dw/util/HashMap');
const BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
const ContentMgr = require('dw/content/ContentMgr');

/**
 * Render logic for the product list component
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commerce Cloud Platform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    const preferences = BlogHelper.getPreferenceSettings();
    const model = modelIn || new HashMap();
    const content = context.content;
    const start = 0;
    const size = preferences.BlogLinkPageArticleCount;
    const srule = 'newest';

    model.blogName = preferences.BlogLinkBlogName;
    model.blogMainCategories = BlogHelper.getMainCategories();
    model.sitesCategories = BlogHelper.getCategories();
    model.category = {
        id: content.folderId,
        name: ContentMgr.getFolder(content.folderId).displayName
    };

    model.templateId = content.templateId;
    model.displayMethod = content.displayMethod;
    model.content = BlogHelper.articleGridContent({
        folderId: content.folderId,
        start: start,
        size: size,
        srule: srule
    });

    return new Template('experience/components/bloglink_dynamic/bloglinkArticleTileGrid').render(model).text;
};
