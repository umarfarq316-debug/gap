'use strict';

const Template = require('dw/util/Template');
const HashMap = require('dw/util/HashMap');
const PageRenderHelper = require('*/cartridge/experience/utilities/PageRenderHelper.js');
const ContentMgr = require('dw/content/ContentMgr');


/**
 * Renders the page
 * @param {dw.experience.PageScriptContext} context The page script context object.
 * @param {dw.util.HashMap} modelIn The model
 * @returns {string} The rendered page
 */
module.exports.render = function (context, modelIn) {
    let model = modelIn || new HashMap();
    const page = context.page;
    let pageMetaData = PageRenderHelper.getPageMetaData(page);

    const content = ContentMgr.getContent(context.content.articleId);
    if (!empty(content)) {
        pageMetaData = PageRenderHelper.getPageMetaData(content);
    }

    model.page = page;
    model.regions = PageRenderHelper.getRegionModelRegistry(page);

    if (PageRenderHelper.isInEditMode()) {
        const HookManager = require('dw/system/HookMgr');
        HookManager.callHook('app.experience.editmode', 'editmode');
        model.resetEditPDMode = true;
    }

    model.CurrentPageMetaData = pageMetaData;

    // render the page
    if (content.online) {
        return new Template('experience/pages/articleDetail').render(model).text;
    } let template = new Template('error/notFound');
    template.setStatusCode(404);
    return template.render().text;
};
