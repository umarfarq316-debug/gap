'use strict';

const Template = require('dw/util/Template');
const HashMap = require('dw/util/HashMap');
const ContentMgr = require('dw/content/ContentMgr');
const Logger = require('dw/system/Logger');
const bloglinkLogger = Logger.getLogger('bloglink', 'bloglink');
const PDArticleModel = require('*/cartridge/models/PDArticleModel');
const Resource = require('dw/web/Resource');
const URLUtils = require('dw/web/URLUtils');

/**
 * Render logic for asset.
 * @param {dw.experience.ComponentScriptContext} context The component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commerce Cloud Platform.
 *
 * @returns {string} The content of the asset to be displayed
 */
module.exports.render = function (context, modelIn) {
    const model = modelIn || new HashMap();
    model.notFoundImage = URLUtils.staticURL('/experience/components/bloglink_assets/articlenotfound.png');
    model.notFoundMessage = Resource.msg('blog.error.articleNotFoundShort', 'bloglink', null);

    try {
        const content = context.content;
        const article = ContentMgr.getContent(content.articleID);

        model.content = new PDArticleModel(article);
        model.showPlaceholderImage = content.showPlaceholderImage || false;
        model.showPlaceholderImage = content.showPlaceholderImage || false;

        if (article.online) {
            switch (content.templateID) {
                case 1:
                    return new Template('experience/components/bloglink_assets/bloglinkArticle1').render(model).text;
                case 2:
                    return new Template('experience/components/bloglink_assets/bloglinkArticle2').render(model).text;
                case 3:
                    return new Template('experience/components/bloglink_assets/bloglinkArticle3').render(model).text;
                default:
                    break;
            }
        }
    } catch (error) {
        bloglinkLogger.error(error.toString());
    }
    return new Template('experience/components/bloglink_assets/bloglinkArticleTileNotFound').render(model).text;
};
