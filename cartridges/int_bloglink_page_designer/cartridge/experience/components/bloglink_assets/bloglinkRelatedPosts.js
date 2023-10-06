'use strict';

const Template = require('dw/util/Template');
const HashMap = require('dw/util/HashMap');
const ContentMgr = require('dw/content/ContentMgr');
const PDArticleModel = require('*/cartridge/models/PDArticleModel');
const Resource = require('dw/web/Resource');
const BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');

/**
 * Render logic for asset.
 * @param {dw.experience.ComponentScriptContext} context The component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commerce Cloud Platform.
 *
 * @returns {string} The content of the asset to be displayed
 */
module.exports.render = function (context, modelIn) {
    const model = modelIn || new HashMap();
    const content = context.content;

    model.relatedPostsTitle = content.relatedPostsTitle || Resource.msg('blog.relatedPosts', 'bloglink', null);

    let relatedPosts = BlogHelper.getRelatedPosts(content.assetId);
    if (relatedPosts) {
        for (let i = 0; i < relatedPosts.length; i += 1) {
            let article = ContentMgr.getContent(relatedPosts[i].ID);
            let articleModel = new PDArticleModel(article);
            relatedPosts[i] = articleModel;
        }
        model.relatedPosts = relatedPosts;
    }
    return new Template('experience/components/bloglink_assets/bloglinkRelatedPosts').render(model).text;
};
